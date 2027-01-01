// The steps of the demons and the hounds: as long and as quick as they really go, and while a foot or a paw is down it stays where it is. Only the picture changes, no rule knows of it.
import { clamp, damp, lerp, smooth } from './math.js';
import { SURE, begin, forget, plant } from './feet.js';
export { SURE };
const DOWN = -0.08, HEEL = -0.07, BALL = 0.13, low = t => Math.min(DOWN * Math.cos(t) - BALL * Math.sin(t), DOWN * Math.cos(t) - HEEL * Math.sin(t)), ball = t => DOWN * Math.sin(t) + BALL * Math.cos(t), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/** How somebody really moves, whatever the rules call their speed: F.go has v (metres a second in their own size), x and z (which way, as seen from the body) and near (their feet are put on the ground). When they run without getting anywhere, in the book or against a wall, the legs run as the rules say. */
export function going(F, x, y, z, yaw, sp, dt, size, floor, near) {
  const K = F.go ||= { px: x, pz: z, vx: 0, vz: 0, v: 0, x: 0, z: 1, idle: 0, near: false, at: {} }, dx = x - K.px, dz = z - K.pz; K.px = x; K.pz = z; if (Math.hypot(dx, dz) > 1.5) K.vx = K.vz = 0; else if (dt > 0) { const k = 1 - Math.exp(-14 * dt); K.vx += (dx / dt - K.vx) * k; K.vz += (dz / dt - K.vz) * k; }
  const real = Math.hypot(K.vx, K.vz); sp = Math.abs(sp); K.idle = sp > 0.3 && real < 0.12 * sp ? K.idle + dt : 0; const mill = K.idle > 0.3, c = -Math.cos(yaw), n = -Math.sin(yaw); K.v = (mill ? sp : real) / size;
  if (mill) { K.x = damp(K.x, 0, 9, dt); K.z = damp(K.z, 1, 9, dt); } else if (real > 0.25) { K.x = damp(K.x, (K.vx * c - K.vz * n) / real, 12, dt); K.z = damp(K.z, (K.vx * n + K.vz * c) / real, 12, dt); }
  K.near = !!(SURE && floor && near && !mill); K.floor = floor; K.size = size; return K;
}
/** Both feet once: how far that takes them, and for how much of it each foot is down. A leg reaches no further than it is long. */
export const stride = (v, heavy = 1) => { const way = (0.56 + 0.45 * v) * heavy; return { way, d: Math.min(0.64, 0.86 / way) }; };
/** How high the hips may be so that the legs still reach the ground at both ends of a step. */
export const hipsAt = ({ way, d }, go, run) => 0.02 + lerp(0.885, lerp(0.095, 0.13, run) + Math.sqrt(0.64 - (way * d * 0.46) ** 2), Math.min(1, go / 0.5));
/** One foot. p: 0 to 1 from where it comes down. Gives where the ankle is before or behind the hip and how high, how far the toes point down, and whether the foot carries. */
const T = { z: 0, y: 0, tilt: 0, on: false };
export function tread(p, { way, d }, high, run) {
  const go = way * d, front = go * lerp(0.5, 0.42, run), rise = lerp(0.5, 0.8, run), land = lerp(-0.14, 0.02, run), q = p < d ? p / d : (p - d) / (1 - d); let z, t, up = 0;
  if (p < d) { z = front - go * q; t = land * (1 - smooth(0, 0.16, q)) + rise * smooth(0.5, 1, q); } else { z = front - go + go * smooth(0, 1, q); t = lerp(rise, land, smooth(0.3, 1, q)); up = Math.sin(q * Math.PI) * high; }
  T.on = p < d; T.tilt = t; T.y = -low(t) + up; T.z = z + BALL - ball(t); return T;
}
/** Before both feet of one picture of somebody on two legs. */
export function afoot(F, x, y, z, yaw, dt) { const K = F.go; if (!K.near) { if (K.was) { forget(F); K.was = false; } return; } K.was = true; const A = K.at, S = K.size; A.x = x / S; A.y = y / S; A.z = z / S; A.yaw = yaw; begin(F, A, K.ground ||= (X, Z, Y) => K.floor(X * S, Z * S, Y * S) / S, dt); }
/** Nothing snaps: when somebody leaps, falls or burns in the middle of a step, the foot goes over from where it was. */
function ease(M, c, free, dt, tilt = 0, sole = 0.08) {
  if (M.free !== undefined && M.free !== free) { M.x = M.a - c.x; M.y = M.b - c.y; M.z = M.c - c.z; M.t = M.d - tilt; } M.free = free; const k = Math.exp(-9 * dt); M.x = (M.x || 0) * k; M.y = (M.y || 0) * k; M.z = (M.z || 0) * k; M.t = (M.t || 0) * k; c.x += M.x; c.y += Math.max(M.y, Math.min(0, sole - c.y)); c.z += M.z; M.a = c.x; M.b = c.y; M.c = c.z; M.d = tilt + M.t; return M.d;
}
/** c: where the foot stands at ease; it is moved to where this step has it. Returns tilt, turn and roll. free: in the air, falling, or kept by something else. */
const turned = { tilt: 0, turn: 0, roll: 0 };
export function footing(F, s, c, ph, step, { high, run, turn, tilt = 0, free = false }, dt, hip) {
  const K = F.go, go = free ? 0 : Math.min(1, K.v / 0.3), w = tread((((ph + (s ? Math.PI : 0)) / 6.2832 - 0.25) % 1 + 1) % 1, step, high, run); c.x += K.x * w.z * go; c.z += K.z * w.z * go; c.y += (w.y - 0.08) * go; turned.tilt = tilt + w.tilt * go * Math.sign(K.z || 1) * Math.min(1, Math.abs(K.z) * 2); turned.turn = turn; turned.roll = 0;
  const M = (K.ease ||= [{}, {}])[s]; if (!K.near) { turned.tilt = ease(M, c, free, dt, turned.tilt); return turned; } const q = plant(F, s, c, turned.tilt, turn, K.at, go, free, dt, w.on, hip); turned.tilt = q.tilt; turned.turn = q.turn; turned.roll = q.roll; turned.tilt = ease(M, c, free, dt, turned.tilt); return turned;
}

// --- four paws ---
/** When each paw comes down, as a part of the whole step: front left, front right, hind left, hind right. Walking one after the other, hunting the hind ones and then the front ones. */
const WALK = [0.25, 0.75, 0, 0.5], HUNT = [0.45, 0.58, 0, 0.12];
export const bounds = v => { const way = 0.8 + 0.27 * Math.max(0, v - 1.3) + 0.2 * Math.min(0, v - 1.3); return { way, d: Math.min(0.62, 0.54 / way) }; };
/** One paw. a: where it stands at ease, moved to where it is. Returns how far it is through its swing, or -1 while it carries. */
export function paw(F, i, a, P, step, { run, high, free }, s, dt) {
  const K = F.go, L = F.paws ||= [0, 1, 2, 3].map(() => ({ on: false, x: 0, z: 0, ex: 0, ez: 0, u: 1, y: 0, ease: {} })), q = L[i], go = free ? 0 : Math.min(1, K.v / 0.4), p = ((P - lerp(WALK[i], HUNT[i], run)) % 1 + 1) % 1, reach = step.way * step.d, air = (p - step.d) / (1 - step.d), on = p < step.d || go < 0.15; let up = 0;
  const along = (p < step.d ? 0.5 - p / step.d : -0.5 + smooth(0, 1, air)) * reach * go; if (p >= step.d) up = Math.sin(air * Math.PI) * high * go; a.x += K.x * along; a.z += K.z * along;
  if (!K.near || free) { q.on = false; q.ex = damp(q.ex, 0, 10, dt); q.ez = damp(q.ez, 0, 10, dt); q.y = damp(q.y, 0, 10, dt); a.x += q.ex; a.z += q.ez; a.y += up + q.y; q.u = 1; ease(q.ease, a, free, dt, 0, 0.045); return p < step.d || go < 0.15 ? -1 : air; }
  const c = -Math.cos(s.yaw), n = -Math.sin(s.yaw), X = s.x + a.x * c + a.z * n, Z = s.z - a.x * n + a.z * c; let x = X, z = Z;
  if (q.on) { x = q.x; z = q.z; const far = Math.hypot(x - X, z - Z), rest = go < 0.15, due = rest ? far > 0.09 && L.every((o, k) => k === i || o.u >= 1 || k === 3 - i) : far > 0.24; if (!on || due) { q.on = false; q.ex = x - X; q.ez = z - Z; q.u = 0; q.long = rest ? 0.2 : on ? 0.12 : 0.1; q.high = on ? 0.05 : 0; q.sx = q.ex; q.sz = q.ez; } }
  if (!q.on) { if (q.u < 1) { q.u = Math.min(1, q.u + dt / q.long); const k = 1 - smooth(0, 1, q.u); q.ex = q.sx * k; q.ez = q.sz * k; up = Math.max(up, Math.sin(q.u * Math.PI) * q.high); } else { q.ex = damp(q.ex, 0, 12, dt); q.ez = damp(q.ez, 0, 12, dt); } x = X + q.ex; z = Z + q.ez; if (on && q.u >= 1) { q.on = true; q.x = x; q.z = z; q.ex = q.ez = 0; } }
  const g = clamp(K.floor(x, z, s.y + 0.1) - s.y, -0.3, 0.3); q.y = damp(q.y, g, q.on ? 40 : 18, dt); const dx = x - s.x, dz = z - s.z; a.x = dx * c - dz * n; a.z = dx * n + dz * c; a.y += q.y + up; ease(q.ease, a, free, dt, 0, 0.045); return q.on ? -1 : q.u < 1 && on ? q.u : clamp(air);
}
