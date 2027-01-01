// What hands do without a gun: they close round the rungs of a ladder, hold what will be thrown, and wind a bandage round an arm.
import { THREE, Mesh3, mat } from './gfx.js';
import { clamp, lerp, smooth } from './math.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), m4 = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), q1 = Q(), q2 = Q();
/** A frame on a round thing: T along it, to where the thumb is, and G from its middle to the wrist. */
const frame = (T, G, out) => { t1.copy(T).normalize(); t2.copy(G).addScaledVector(t1, -t1.dot(G)).normalize(); return out.setFromRotationMatrix(m4.makeBasis(t1, t2, t3.crossVectors(t1, t2))); };
/** How a hand lies on something round, whichever way that is turned. w: the wrist as it was found on a thing; c: the middle of what it holds there; T: along it, to the thumb. */
export function around(w, c, T) { const f = frame(T, w.at.clone().sub(c), Q()).invert(); return { at: w.at.clone().sub(c).applyQuaternion(f), q: f.clone().multiply(w.q) }; }
/** Where wrist and hand are when they hold it at p. Fills at and q. */
export function on(g, p, T, G, at, q) { frame(T, G, q1); at.copy(g.at).applyQuaternion(q1).add(p); q.copy(q1).multiply(g.q); }

// --- ladders: the same measures as the picture in js/props.js ---
const FIRST = 0.28, GAP = 0.31, TOP = 0.65, HALF = 0.16, HAND = 1.42, FOOT = 0.26;
/** How high the rung is, counted from the lowest. Before the first there is the ground. */
export const rungAt = (l, i) => i < 0 ? l.y0 : l.y0 + FIRST + GAP * i;
export const topRung = l => { let i = 0; while (rungAt(l, i + 1) < l.y1 + TOP) i++; return i; };
/** How far a ladder stands from the wall at this height. */
const lean = (l, y) => 0.05 + 0.16 * (1 - (y - l.y0) / (l.y1 - l.y0));
/** The ladder somebody climbs, of those that there are. */
export function ladderOf(L, x, z) { let b = null, d = 1.2; for (const l of L || []) { const q = Math.hypot(l.x + l.nx * 0.42 - x, l.z + l.nz * 0.42 - z); if (q < d) { d = q; b = l; } } return b; }
/** Hands and feet on the rungs, each on every second one: a hand stays where it holds until the body has passed it, then it goes on to the next. Returns null when the ladder is not before them. out.p: left hand, right hand, left foot, right foot as seen from the body. */
const out = { p: [V(), V(), V(), V()], away: V(), held: [0, 0, 0, 0] };
export function climb(f, s, l, dt) {
  const c = -Math.cos(s.yaw), n = -Math.sin(s.yaw), into = (x, z, v, y) => { const dx = x - s.x, dz = z - s.z; return v.set(dx * c - dz * n, y - s.y, dx * n + dz * c); };
  out.away.set(l.nx * c - l.nz * n, 0, l.nx * n + l.nz * c); if (out.away.z > -0.35) { f.climb = null; return null; }
  const K = f.climb ||= { l, y: s.y, v: 0, L: [0, 1, 2, 3].map(k => ({ i: null, y: 0, from: 0, u: 1, long: 0.2 })) }; if (dt > 0) K.v = lerp(K.v, Math.abs(s.y - K.y) / dt, 1 - Math.exp(-10 * dt)); K.y = s.y; const top = topRung(l), left = l.nz * c + l.nx * n > 0 ? 1 : -1 /* which way along a rung is their left */;
  for (let k = 0; k < 4; k++) {
    const q = K.L[k], foot = k > 1, odd = foot ? (k + 1) % 2 : k % 2, mid = s.y + (foot ? FOOT : HAND), near = clamp(odd + 2 * Math.round(((mid - l.y0 - FIRST) / GAP - odd) / 2), foot ? odd - 2 : odd, (top - odd) % 2 ? top - 1 : top);
    if (q.i === null) { q.i = near; q.y = rungAt(l, near); } else if (near !== q.i && Math.abs(mid - rungAt(l, q.i)) > GAP * 1.06 && q.u >= 1 && K.L[k ^ 1].u >= 1 /* the other one holds meanwhile */) { q.i = near; q.from = q.y; q.u = 0; q.long = clamp(0.27 / Math.max(K.v, 0.1), 0.12, 0.3); }
    if (q.u < 1) { q.u = Math.min(1, q.u + dt / q.long); q.y = lerp(q.from, rungAt(l, q.i), smooth(0, 1, q.u)); }
    const u = (k % 2 ? -1 : 1) * left * (foot ? 0.1 : 0.14), o = lean(l, q.y) + Math.sin(q.u * Math.PI) * (foot ? 0.07 : 0.06); out.held[k] = 1 - Math.sin(q.u * Math.PI); into(l.x + l.nz * u + l.nx * o, l.z - l.nx * u + l.nz * o, out.p[k], q.y);
  }
  return out;
}

// --- what is thrown ---
/** grip: 0 fist, 1 the hand round something thick. c: what part of the thing is in the hand. along: which way of the thing the thumb points. hangs: by its handle. wide: how far the fingers are open. */
export const THROWN = {
  toss: { grip: 0, c: [0, 0, 0.066], along: [0, 0, -1] }, fusee: { grip: 0, c: [0, -0.05, 0], along: [0, 1, 0] }, lamp: { grip: 0, c: [0, 0.165, 0], along: [1, 0, 0], hangs: 1 },
  flask: { grip: 1, c: [0, -0.02, 0], along: [0, 1, 0], wide: 1 }, dynamite: { grip: 1, c: [0, -0.01, 0], along: [0, 1, 0], wide: 1 }, decoy: { grip: 1, c: [0.008, 0, 0], along: [0, 1, 0], wide: 1.2 },
};
for (const k in THROWN) { const t = THROWN[k], A = V(...t.along); t.c = V(...t.c); t.f = frame(A, Math.abs(A.y) > 0.5 ? V(1, 0, 0) : V(0, 1, 0), Q()).invert(); }
/** The thing goes where the hand really is. bone: that hand; g: how it holds. swing: how far a lamp swings back. */
export function carry(o, t, bone, g, swing = 0) {
  q1.copy(g.q).invert().premultiply(bone.quaternion); t1.copy(g.at).applyQuaternion(q1).negate().add(bone.position);
  if (t.hangs) { t2.set(1, 0, 0).applyQuaternion(q1); o.quaternion.setFromAxisAngle(t3.set(1, 0, 0), swing).premultiply(q2.setFromAxisAngle(t3.set(0, 1, 0), Math.atan2(-t2.z, t2.x))); } else o.quaternion.copy(q1).multiply(t.f);
  o.position.copy(t.c).applyQuaternion(o.quaternion).negate().add(t1);
}

// --- a bandage: bands round the left forearm, one turn after the other, the strip that is pulled tight, and the roll it comes from ---
const TURNS = 7, PART = 16, LONG = 0.15, FROM = 0.085; let G = null;
function build() {
  const P = [], N = [], C = [], I = [], n = TURNS * PART, r = y => lerp(0.0445, 0.0345, y / LONG);
  for (let i = 0; i <= n; i++) { const a = i / PART * Math.PI * 2, y = i / n * (LONG - 0.026), c = Math.cos(a), s = Math.sin(a), dirt = 0.9 + 0.1 * Math.sin(a * 1.7 + 1) - (i % 23 === 0 ? 0.12 : 0); [[0, 0.0005, 0.72], [0.004, 0.0022, 1], [0.026, 0.0026, 1], [0.03, 0.001, 0.7]].forEach(([h, d, k]) => { const R = r(y + h) + d + i / n * 0.0006; P.push(c * R, y + h, s * R * 1.04); N.push(c, 0.1, s); k *= dirt; C.push(0.33 * k, 0.285 * k, 0.215 * k); }); if (i < n) for (let k = 0; k < 3; k++) { const b = i * 4 + k; I.push(b, b + 1, b + 4, b + 1, b + 5, b + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const roll = new Mesh3().paint(0.3, 0.26, 0.195).tube([[0, -0.031, 0, 0.0225], [0, 0.031, 0, 0.0225]], 14, { cap: true }).build(), strip = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5); strip.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: strip.attributes.position.count * 3 }, (_, i) => [0.32, 0.275, 0.205][i % 3]), 3));
  G = { g, roll, strip, M: mat({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }, { key: 'bandage' }), n: I.length };
}
/** tone: how bright the cloth is; close to the eyes it is darker, or it would shine in the dusk. */
export function makeBandage(tone = 1) { if (!G) build(); const M = tone === 1 ? G.M : mat({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide, color: new THREE.Color(tone, tone * 0.94, tone * 0.84) }, { key: 'bandage-near', vHead: 'varying vec3 vC;', vPos: 'vC = position;', fHead: 'varying vec3 vC;', fColor: 'float cn = texture2D(uNoise, vC.xy*9. + vC.z*7.).r, cw = sin(vC.y*2600.)*sin(atan(vC.z, vC.x)*130.); diffuseColor.rgb *= .62 + .6*cn + cw*.07;' }), o = new THREE.Group(), g = G.g.clone(), band = new THREE.Mesh(g, M), roll = new THREE.Mesh(G.roll, M), strip = new THREE.Mesh(G.strip, M); band.castShadow = roll.castShadow = true; o.add(band, roll, strip); return { o, band, roll, strip, k: 0, free() { g.dispose(); } }; }
/** k: how much of it is on. busy: still winding. elbow, wrist, hand: the bones of the left forearm and the right hand; h: how that hand holds the roll. */
export function wind(b, k, busy, elbow, wrist, hand, h) {
  b.k = k; t1.copy(wrist.position).sub(elbow.position).normalize(); b.band.position.copy(elbow.position).addScaledVector(t1, FROM); b.band.quaternion.setFromUnitVectors(t2.set(0, 1, 0), t1); const i = Math.round(clamp(k) * TURNS * PART); b.band.geometry.setDrawRange(0, i * 18); b.band.visible = i > 2; b.roll.visible = b.strip.visible = busy; if (!busy) return;
  q1.copy(h.q).invert().premultiply(hand.quaternion); b.roll.position.copy(h.at).applyQuaternion(q1).negate().add(hand.position); b.roll.quaternion.copy(q1).multiply(q2.setFromUnitVectors(t2.set(0, 1, 0), t3.set(1, 0, 0)));
  // from the last turn on the arm to the roll
  const y = clamp(k) * (LONG - 0.026) + 0.013, R = lerp(0.0445, 0.0345, y / LONG) + 0.002; t2.copy(elbow.position).addScaledVector(t1, FROM + y); t3.copy(b.roll.position).sub(t2); t3.addScaledVector(t1, -t3.dot(t1)).normalize(); t2.addScaledVector(t3, R * 0.96); t3.copy(b.roll.position).sub(t2); const l = t3.length(); b.strip.position.copy(t2); b.strip.scale.set(0.026, 0.0016, Math.max(0.001, l)); t3.normalize(); m4.makeBasis(t1.addScaledVector(t3, -t1.dot(t3)).normalize(), t2.crossVectors(t3, t1), t3); b.strip.quaternion.setFromRotationMatrix(m4);
}
/** Where on the forearm the next turn goes. */
export const nextTurn = k => FROM + clamp(k) * (LONG - 0.026) + 0.013;
