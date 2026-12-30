// How a dead one falls: the body becomes points held together by bones, thrown by the blow that killed it. No two falls are the same.
// Only the picture: the rules do not know about it, so every browser may show its own.
// The first moment, while there is strength left, is worked out here. Then the physics engine (js/weight.js) takes over; without it this goes on to the end.
import { THREE } from './gfx.js';
import { J } from './bodies.js';
import { clamp } from './math.js';

const N = 18, TOP = 17, H = 1 / 60, V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const SKULL = [J[4][0], J[4][1] + 0.2, J[4][2]], at = i => (i === TOP ? SKULL : J[i]), USED = [0, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, TOP];
const FAT = []; for (const [i, r] of [[0, 0.12], [2, 0.12], [4, 0.09], [TOP, 0.09], [5, 0.085], [8, 0.085], [6, 0.05], [9, 0.05], [7, 0.035], [10, 0.035], [11, 0.1], [14, 0.1], [12, 0.065], [15, 0.065], [13, 0.07], [16, 0.07]]) FAT[i] = r;
const HEAVY = []; for (const i of USED) HEAVY[i] = [0, 2].includes(i) ? 3 : [5, 8, 11, 14, 4].includes(i) ? 1.8 : [7, 10].includes(i) ? 0.6 : 1;
/** [from, to, how stiff, the least part of its length it may be pressed to: 0 for a rod that keeps its length]. */
const RODS = [[0, 11, 1], [0, 14, 1], [11, 14, 1], [2, 5, 1], [2, 8, 1], [5, 8, 1], [0, 2, 1], [2, 4, 1], [4, TOP, 1], [5, 6, 1], [6, 7, 1], [8, 9, 1], [9, 10, 1], [11, 12, 1], [12, 13, 1], [14, 15, 1], [15, 16, 1], [5, 4, 0.25], [8, 4, 0.25], [11, 5, 0.12], [14, 8, 0.12], [11, 8, 0.12], [14, 5, 0.12],
  [2, TOP, 0.6, 0.74], [5, TOP, 0.6, 0.72], [8, TOP, 0.6, 0.72], [11, 5, 0.6, 0.7], [14, 8, 0.6, 0.7], [5, 7, 0.5, 0.34], [8, 10, 0.5, 0.34], [11, 13, 0.6, 0.42], [14, 16, 0.6, 0.42], [12, 2, 0.5, 0.5], [15, 2, 0.5, 0.5], [12, 15, 0.4, 0.7], [13, 16, 0.4, 0.6], [6, 2, 0.4, 0.6], [9, 2, 0.4, 0.6], [7, 0, 0.4, 0.4], [10, 0, 0.4, 0.4]].map(([a, b, k, least = 0]) => ({ a, b, k, least, l: far(at(a), at(b)) }));
/** While something of the old strength is left, these keep the shape they had. The first two are the legs. */
const TONE = [[11, 13], [14, 16], [0, TOP], [2, 12], [2, 15], [5, 10], [8, 7]];
const x = V(), y = V(), z = V(), m4 = new THREE.Matrix4(), frame = (X, Y, q) => { y.copy(Y).normalize(); z.crossVectors(X, y).normalize(); x.crossVectors(y, z); return q.setFromRotationMatrix(m4.makeBasis(x, y, z)); }, sub = (o, a, b) => o.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const a = V(), b = V(), c = V(), F = V(), restHip = frame(sub(a, J[11], J[14]), sub(b, J[2], J[0]), Q()).invert(), restChest = frame(sub(a, J[5], J[8]), sub(b, J[2], J[0]), Q()).invert(), restHead = frame(a.set(1, 0, 0), sub(b, SKULL, J[4]), Q()).invert();

/** root, B: the figure as it was drawn last. o: the dead one, with o.fall. tool: what it holds, or nothing. limb, follow: from dead.js. weight: the physics, or nothing. tie: it may not get away from this spot. */
export function makeFall({ root, B, o, tool, space, limb, follow, size = 1, weight = null, tie = null }) {
  const P = new Float64Array(N * 3), W = new Float64Array(N * 3), floor = new Float64Array(N), f = o.fall, blast = f.k === 3, burnt = f.k === 4, head = f.k === 1 || f.head === true, power = f.n ?? 1, r = (() => { let s = (o.id * 7919 + 13) % 2147483647 || 1; for (let i = 0; i < 4; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), way = r(), turn = (r() - 0.5) * 2, l = Math.hypot(f.x, f.z) || 1, dx = f.x / l, dz = f.z / l, y0 = root.position.y, hy = y0 + (f.h ?? 1.2);
  root.updateMatrix(); const put = (i, v) => { v.applyMatrix4(root.matrix); P[i * 3] = W[i * 3] = v.x; P[i * 3 + 1] = W[i * 3 + 1] = v.y; P[i * 3 + 2] = W[i * 3 + 2] = v.z; }; for (const i of USED) if (i !== TOP) put(i, a.copy(B[i].position)); put(TOP, a.set(0, 0.2, 0).applyQuaternion(B[4].quaternion).add(B[4].position));
  const gap = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]), tone = TONE.map(([i, j]) => [i, j, gap(i, j)]), strong = blast ? 0.05 : head ? 0.06 + r() * 0.16 : burnt ? 0.8 : 0.25 + r() * 0.75, knees = !head && !blast && way < 0.42, steps = !head && !blast && !knees && way > 0.68, clutch = !head && !blast && r() < 0.6, late = r() < 0.4 ? 1.3 + r() * 1.2 : 99;
  // the blow: strongest where it struck, a little for the rest, and a turn to one side
  const kick = (i, vx, vy, vz) => { W[i * 3] -= vx * H; W[i * 3 + 1] -= vy * H; W[i * 3 + 2] -= vz * H; }; const walk = Math.min(3, o.sp || 0), fx = -Math.sin(o.yaw) * walk, fz = -Math.cos(o.yaw) * walk, spin = (turn * (blast ? 5 : head ? 1.6 : 3.4)) * Math.min(1.3, 0.5 + power * 0.6);
  for (const i of USED) { const Y = P[i * 3 + 1], near = Math.exp(-(((Y - hy) / 0.3) ** 2)), v = blast ? 3.2 + r() * 2.2 : (head ? (i === TOP || i === 4 ? 4.4 : 0.35) : 0.35 + near * (1 + power * 2.1)) * (burnt ? 0.25 : 1), X = P[i * 3] - P[0], Z = P[i * 3 + 2] - P[2]; kick(i, fx * 0.8 + dx * v - Z * spin, blast ? 2.2 + r() * 1.8 : f.k === 2 && i > 11 ? 0.8 : 0, fz * 0.8 + dz * v + X * spin); }
  const T = tool ? { p: tool.position.clone(), w: tool.position.clone(), q: V(), v: V(), len: 0.42, off: 0.12 + r() * 0.5 } : null; if (T) { T.q.set(0, 0, -T.len).applyQuaternion(tool.quaternion).add(T.p); T.v.copy(T.q); }
  const stuck = o.up > 0.02 && o.kind !== 'drowned' ? 0.4 : 0; // still half in the ground: first the earth lets go of it
  const from = USED.reduce((o, i) => { o[i] = P[i * 3 + 1]; return o; }, []);
  let t = 0, spare = 0, calm = 0, n = 0; const big = FAT.map(v => v * size); let L = null, G = null; const S = { done: false, step, free() { L?.free(); G?.free(); L = G = null; S.done = true; }, get body() { return L; }, get t() { return t; }, P };
  const probe = { x: 0, y: 0, z: 0 };
  function tick() {
    t += H; n++; const drag = t > 1.6 ? 0.955 : 0.994; let most = 0;
    if (t > late && t < late + 0.12) { kick(13, (r() - 0.5) * 9, r() * 5, (r() - 0.5) * 9); kick(10, (r() - 0.5) * 8, r() * 4, (r() - 0.5) * 8); }
    for (const i of USED) { const k = i * 3; for (let j = 0; j < 3; j++) { const v = clamp((P[k + j] - W[k + j]) * drag, -0.16, 0.16); W[k + j] = P[k + j]; P[k + j] += v; most = Math.max(most, Math.abs(v)); } P[k + 1] -= 9.8 * H * H; }
    const s = Math.max(0, 1 - t / strong); // what is left of the strength
    if (steps && s > 0) for (const [i, u] of [[13, 0], [16, 0.5]]) { const q = (t * 2.6 + u) % 1; if (q < 0.5) { P[i * 3] += dx * 0.03 * s; P[i * 3 + 2] += dz * 0.03 * s; P[i * 3 + 1] += 0.012 * s; } }
    if (clutch && t < strong + 0.3) for (const i of [7, 10]) { const k = 0.05; P[i * 3] += (P[6] * 0.6 + P[0] * 0.4 + dx * -0.12 - P[i * 3]) * k; P[i * 3 + 1] += (Math.min(hy, P[7]) - P[i * 3 + 1]) * k; P[i * 3 + 2] += (P[8] * 0.6 + P[2] * 0.4 + dz * -0.12 - P[i * 3 + 2]) * k; }
    for (let pass = 0; pass < 7; pass++) {
      if (s > 0) for (let q = 0; q < TONE.length; q++) { const [i, j, d0] = tone[q], k = q < 2 ? (knees ? Math.max(0, 1 - t / 0.12) : s) * 0.45 : s * 0.3; pull(i, j, d0, k); }
      for (const R of RODS) { if (R.least) { if (gap(R.a, R.b) < R.l * size * R.least) pull(R.a, R.b, R.l * size * R.least, R.k); } else pull(R.a, R.b, R.l * size, R.k); }
      facing(); for (const [i, j, k, sg] of [[11, 12, 13, 1], [14, 15, 16, 1], [5, 6, 7, -1], [8, 9, 10, -1]]) bend(i, j, k, sg);
      for (const i of USED) { const k = i * 3; if (pass === 0 && (n + i) % 3 === 0 || n === 1 && !pass) floor[i] = space.floor(P[k], P[k + 2], P[k + 1] - big[i], 0.03); let g = floor[i] + big[i]; if (t < stuck && from[i] < g) g = from[i] + (g - from[i]) * (t / stuck); if (P[k + 1] < g) { P[k + 1] = g; const grip = 0.32; W[k] += (P[k] - W[k]) * grip; W[k + 2] += (P[k + 2] - W[k + 2]) * grip; W[k + 1] = Math.min(W[k + 1], g + 0.004); if (W[k + 1] < g) W[k + 1] = g; } }
    }
    for (const i of USED) if ((n + i) % 2 === 0) { const k = i * 3; probe.x = P[k]; probe.y = P[k + 1] - big[i]; probe.z = P[k + 2]; if (space.push(probe, big[i], big[i] * 2)) { P[k] = probe.x; P[k + 2] = probe.z; } }
    if (T) { for (const [p, w] of [[T.p, T.w], [T.q, T.v]]) { c.copy(p).sub(w).multiplyScalar(0.992); w.copy(p); p.add(c); p.y -= 9.8 * H * H; } const held = t < T.off; for (let k = 0; k < 3; k++) { if (held) { T.p.set(P[30], P[31], P[32]); } c.copy(T.q).sub(T.p); const d = c.length() || 1; c.multiplyScalar((d - T.len) / d * (held ? 1 : 0.5)); T.q.sub(c); if (!held) T.p.add(c); for (const [p, w] of [[T.p, T.w], [T.q, T.v]]) { const g = space.floor(p.x, p.z, p.y, 0.02) + 0.025; if (p.y < g) { p.y = g; w.y = Math.max(w.y, g); w.x += (p.x - w.x) * 0.25; w.z += (p.z - w.z) * 0.25; } } } }
    calm = most < 0.0012 ? calm + 1 : 0; if (t > 1.2 && calm > 15 && t > (late < 9 ? late + 0.6 : 0) || t > 6) S.done = true;
  }
  function pull(i, j, d0, k) { const p = i * 3, q = j * 3, X = P[q] - P[p], Y = P[q + 1] - P[p + 1], Z = P[q + 2] - P[p + 2], d = Math.sqrt(X * X + Y * Y + Z * Z) || 1e-6, wi = 1 / HEAVY[i], wj = 1 / HEAVY[j], e = (d - d0) / d * k / (wi + wj); P[p] += X * e * wi; P[p + 1] += Y * e * wi; P[p + 2] += Z * e * wi; P[q] -= X * e * wj; P[q + 1] -= Y * e * wj; P[q + 2] -= Z * e * wj; }
  const v3 = (o, i, j) => o.set(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]);
  function facing() { v3(a, 11, 14); v3(b, 2, 0); F.crossVectors(a, b).normalize(); }
  /** Knees bend to the front and elbows to the back. */
  function bend(i, j, k, sg) { v3(a, k, i); const d = a.length() || 1; a.divideScalar(d); v3(b, j, i); b.addScaledVector(a, -b.dot(a)); const h = b.dot(F) * sg; if (h < 0) { const e = -h * 0.35 * sg; P[j * 3] += F.x * e; P[j * 3 + 1] += F.y * e; P[j * 3 + 2] += F.z * e; } }
  const q0 = Q(), q1 = Q();
  /** From now on it is a thing with weight among other things. */
  function handOver() {
    const v = new Float64Array(N * 3); for (let k = 0; k < v.length; k++) v[k] = clamp((P[k] - W[k]) / H, -9, 9); facing(); L = weight.body({ P, V: v, size, tie, front: [F.x, F.y, F.z] });
    if (T) { b.copy(T.q).sub(T.p).normalize(); G = weight.thing({ p: T.p.clone().add(T.q).multiplyScalar(0.5).toArray(), q: q0.setFromUnitVectors(a.set(0, 0, -1), b).clone(), v: c.copy(T.p).sub(T.w).divideScalar(H).clampLength(0, 6).toArray(), w: [(r() - 0.5) * 5, (r() - 0.5) * 5, (r() - 0.5) * 5], shape: { box: [0.02, 0.035, T.len / 2] }, kg: 1.2, bounce: 0.15, grip: 0.8 }); }
  }
  function carried(dt) {
    t += dt; if (t > late && !S.jerked && !L.gone) { S.jerked = true; L.jerk(8, (r() - 0.5) * 3, r() * 2, (r() - 0.5) * 3); L.jerk(6, (r() - 0.5) * 3, r() * 2, (r() - 0.5) * 3); }
    if (G && G.gone) G = null; if (G) { const p = G.o.translation(), w = G.o.rotation(); tool.quaternion.set(w.x, w.y, w.z, w.w); tool.position.set(0, 0, T.len / 2).applyQuaternion(tool.quaternion).add(a.set(p.x, p.y, p.z)); if (t > 6 && G.asleep) { G.free(); G = null; } }
    if (L.gone) { S.done = true; show(true); return; } if (L.asleep && S.still) return; S.still = L.asleep; L.read(P); show(true);
  }
  function show(body) {
    root.position.set(P[0], P[1] - 0.9 * size, P[2]); root.quaternion.identity(); const pos = (i, k = i) => B[i].position.set((P[k * 3] - root.position.x) / size, (P[k * 3 + 1] - root.position.y) / size, (P[k * 3 + 2] - root.position.z) / size); for (const i of USED) if (i !== TOP) pos(i);
    frame(v3(a, 11, 14), v3(b, 2, 0), q0).multiply(restHip); B[0].quaternion.copy(q0); v3(b, 2, 0).normalize().multiplyScalar(0.65); b.add(v3(c, 4, 2).normalize().multiplyScalar(0.35)); v3(a, 5, 8); frame(a.clone(), b, q1).multiply(restChest); B[2].quaternion.copy(q1); follow(B, 1, 0, q0.clone().slerp(q1, 0.5)); follow(B, 3, 2);
    frame(v3(a, 5, 8).clone(), v3(b, TOP, 4), q0).multiply(restHead); B[4].quaternion.copy(q0); B[3].quaternion.slerp(q0, 0.4); facing(); const f0 = F.clone();
    for (const [n4, i, j, k, sg] of [[2, 11, 12, 13, 1], [3, 14, 15, 16, 1], [0, 5, 6, 7, -1], [1, 8, 9, 10, -1]]) { v3(a, k, i).normalize(); v3(b, j, i); b.addScaledVector(a, -b.dot(a)); limb(B, n4, b.multiplyScalar(12).addScaledVector(f0, sg * 0.25)); if (sg > 0) B[k].quaternion.multiply(q1.setFromAxisAngle(c.set(1, 0, 0), 0.55)); }
    if (T && !body) { tool.position.copy(T.p); tool.quaternion.setFromUnitVectors(a.set(0, 0, -1), b.copy(T.q).sub(T.p).normalize()); }
  }
  let drawn = false; // whoever lay there already is done before the first picture, and still has to be laid down
  function step(dt) { if (S.done) { if (!drawn) { drawn = true; show(); } return; } drawn = true; if (L) { carried(dt); return; } spare = Math.min(spare + dt, 4 * H); while (spare >= H && !S.done) { spare -= H; tick(); if (weight && !S.done && t > stuck && (t > strong * 0.85 || t > 0.8 || P[1] < y0 + 0.5 * size)) { handOver(); break; } } show(); }
  if (o.t > 40) { for (let i = Math.min(o.t, 300); i > 0 && !S.done; i--) tick(); } return S;
}
