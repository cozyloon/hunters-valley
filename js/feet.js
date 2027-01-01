// Feet that stand: whoever is near puts each foot down on the real ground and leaves it there until the next step, also when stopping, turning or going sideways. Only the picture changes, no rule knows of it. Without it the legs move as figure.js has always moved them.
import { clamp, damp, lerp, smooth } from './math.js';
/** ?feet=off: the legs as they moved before. */
export const SURE = typeof location === 'undefined' || !/[?&]feet=off/.test(location.search);
/** From the ankle to the sole: down, then back to the heel or forward to the ball of the foot. 'flat' is the ankle itself, for one who stands. */
const SOLE = { heel: [-0.08, -0.07], ball: [-0.08, 0.13], flat: [0, 0] }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const LEG = 0.812, ROOM = 0.15, ON = 0.022, OFF = 0.034 /* how high the sole is when a step puts it down, and when it takes it up */, AIR = 0.26, CLEAR = 0.023, HALT = 0.2;
const foot = () => ({ on: false, part: 'flat', x: 0, z: 0, yaw: 0, y: 0, ex: 0, ez: 0, ey: 0, u: 1, long: 0.26, pitch: 0, roll: 0, p: 0, r: 0, lx: 0, lz: 0, lw: 0, lt: 0, up: 0, air: false, soon: false }), out = { tilt: 0, turn: 0, roll: 0 };
/** How high the part of the sole is above the ankle's foot, and how far before it, with the foot tilted. */
const down = (k, t) => SOLE[k][0] * Math.cos(t) - SOLE[k][1] * Math.sin(t), ahead = (k, t) => SOLE[k][0] * Math.sin(t) + SOLE[k][1] * Math.cos(t);

/** Before both feet of one picture. floor(x, z, y): how high one stands there. Gives how far the body sinks so that the lower foot reaches. */
export function begin(f, s, floor, dt) {
  const F = f.feet ||= { L: [foot(), foot()], x: s.x, z: s.z, sink: 0 }; F.floor = floor; if (Math.hypot(s.x - F.x, s.z - F.z) > 1.2) forget(f); F.x = s.x; F.z = s.z;
  const low = Math.min(0, ...F.L.map(q => q.y)); F.sink = damp(F.sink, clamp(-low * 0.8, 0, 0.05), 8, dt); return F.sink;
}
export function forget(f) { if (f.feet) for (const q of f.feet.L) Object.assign(q, foot()); }

const ground = (F, x, z, y) => { const g = F.floor(x, z, y + 0.05) - y; return Math.abs(g) > 0.34 ? 0 : g; };
/** The foot leaves the ground: what lies between it and where the step wants it goes away softly. air: the step itself lifts it. */
function away(q, x, z, w, long, high, air) { q.sx = q.ex = x; q.sz = q.ez = z; q.sy = q.ey = w; q.u = 0; q.long = long; q.high = high; q.air = air; }

/** One foot. b: where the step wants the ankle, as seen from the body; it is moved to where the foot really is. tilt: toes down; turn: outwards. go: 0 stands, 1 moves. free: in the air, on a ladder, falling. stands: whether the step has this foot on the ground, if it knows; otherwise the height of the sole tells. hip: where the leg hangs; nobody steps further than it is long. */
export function plant(f, i, b, tilt, turn, s, go, free, dt, stands, hip) {
  if (!free) b.y -= Math.min(0, b.y + down('ball', tilt), b.y + down('heel', tilt)); // no toes in the ground

  const F = f.feet, q = F.L[i], other = F.L[1 - i], c = -Math.cos(s.yaw), n = -Math.sin(s.yaw), face = s.yaw + Math.PI;
  const X = s.x + b.x * c + b.z * n, Z = s.z - b.x * n + b.z * c, W = face + turn; let x = X, z = Z, w = W, lift = 0;
  const hb = b.y + down('ball', tilt), hh = b.y + down('heel', tilt), still = go < 0.15, part = still ? 'flat' : hh < hb ? 'heel' : 'ball', sole = k => { const t = tilt + q.p, l = ahead(k, t); return b.y + q.y + down(k, t) - ground(F, X + q.ex + Math.sin(W) * l, Z + q.ez + Math.cos(W) * l, s.y); } /* on a slope the ground comes sooner or later than the step knows */, own = Math.min(hb, hh), touch = still || (stands ?? (q.on ? q.soon || own < OFF : free ? own < ON : clamp(Math.min(sole('ball'), sole('heel')), own - 0.006, own + 0.006) < ON)); if (q.soon && own < ON) q.soon = false; /* it came down before the step had it down */
  if (free) { q.on = q.air = false; q.ex = q.ez = q.ey = 0; q.u = 1; }
  else {
    if (q.on) {
      if (q.part !== part) { const k = ahead(part, q.lt); q.x = q.lx + Math.sin(q.yaw) * k; q.z = q.lz + Math.cos(q.yaw) * k; q.part = part; }
      const k = ahead(part, tilt + q.p); x = q.x - Math.sin(q.yaw) * k; z = q.z - Math.cos(q.yaw) * k; w = q.yaw; const far = Math.hypot(x - X, z - Z), round = Math.abs(wrap(w - W));
      const due = still ? (far > 0.085 || round > 0.42) && other.on : far > 0.3 || round > 0.75 && other.on; if (!touch || due || far > 0.6) { q.on = false; away(q, x - X, z - Z, wrap(w - W), still ? 0.28 : touch ? 0.16 + far * 0.4 : AIR, still ? 0.035 + Math.min(0.05, far * 0.25) : touch ? 0.06 : 0, !touch); }
    }
    if (!q.on) {
      if (still && q.air) away(q, q.lx - X, q.lz - Z, wrap(q.lw - W), HALT, 0, false); // stopped with a foot in the air: it still comes down in its own time
      if (q.u < 1) { q.u = Math.min(1, q.u + dt / q.long); const k = 1 - smooth(0, 1, q.u); q.ex = q.sx * k; q.ez = q.sz * k; q.ey = q.sy * k; lift = Math.sin(q.u * Math.PI) * q.high; }
      x = X + q.ex; z = Z + q.ez; w = W + q.ey;
      if (hip) { const hx = s.x + hip.x * c + hip.z * n, hz = s.z - hip.x * n + hip.z * c, dy = hip.y - b.y - q.y - lift, R = Math.sqrt(Math.max(0.01, LEG * LEG - dy * dy)), d = Math.hypot(x - hx, z - hz); if (d > R) { const k = lerp(1, R / d, smooth(0.35, 1, q.u)); /* not at once when it has just left the ground behind */ x = hx + (x - hx) * k; z = hz + (z - hz) * k; } }
      if (other.on) { const dx = x - other.lx, dz = z - other.lz, d = Math.hypot(dx, dz); if (d < ROOM && d > 0.01) { x = other.lx + dx * ROOM / d; z = other.lz + dz * ROOM / d; } } // round the leg that stands, not through it
      if (touch && (q.u >= 1 || q.air)) { const k = ahead(part, tilt + q.p); q.on = true; q.soon = stands === undefined && own >= ON; q.air = false; q.part = part; q.yaw = w; q.x = x + Math.sin(w) * k; q.z = z + Math.cos(w) * k; lie(F, q, x, z, w, s); }
    }
  }
  q.lx = x; q.lz = z; q.lw = w; q.lt = tilt + q.p; let g = 0; if (!free) { g = q.on ? q.gy - s.y : ground(F, x, z, s.y); if (Math.abs(g) > 0.34) g = 0; } q.y = damp(q.y, g, q.on ? 30 : 16, dt); const lay = free ? 0 : q.on ? 1 : 0; /* the foot keeps the slope in the air */ q.p = damp(q.p, q.pitch * lay, 16, dt); q.r = damp(q.r, q.roll * lay, 16, dt);
  /* on its way a foot passes over the ground, it does not skim it */ { let need = 0; if (!free && !q.on && !still) { const t = tilt + q.p; for (const k of ['ball', 'heel']) { const l = ahead(k, t); need = Math.max(need, CLEAR - (b.y + q.y + lift + down(k, t) - ground(F, x + Math.sin(w) * l, z + Math.cos(w) * l, s.y))); } need = Math.min(need, 0.05); } q.up = damp(q.up, need, need > q.up ? 60 : 22, dt); lift += q.up; }
  const dx = x - s.x, dz = z - s.z; b.x = dx * c - dz * n; b.z = dx * n + dz * c; b.y += q.y + lift; out.tilt = tilt + q.p + (lift - q.up) * 1.6; out.turn = wrap(w - face); out.roll = q.r; return out;
}
/** The foot comes down: how the ground lies under it. */
function lie(F, q, x, z, w, s) { const y = s.y + 0.05, sx = Math.sin(w), cz = Math.cos(w), h = (a, b) => F.floor(x + sx * a + cz * b, z + cz * a - sx * b, y); q.gy = h(0, 0); const t = h(0.13, 0), e = h(-0.07, 0), l = h(0.02, 0.05), r = h(0.02, -0.05), ok = Math.max(Math.abs(t - q.gy), Math.abs(e - q.gy), Math.abs(l - r)) < 0.11; q.pitch = ok ? clamp(Math.atan2(e - t, 0.2), -0.45, 0.45) : 0; q.roll = ok ? clamp(Math.atan2(l - r, 0.1), -0.35, 0.35) : 0; }

/** How far the dead go with both feet once, in metres, at this speed. */
export const pace = sp => 0.55 + 0.43 * sp;
const step = { z: 0, y: 0, tilt: 0, on: false };
/** The walk of the dead: a good leg that carries them and a bad one that is there for a shorter time, stays behind and is pulled after, its toes along the ground. Chasing they throw both forward. p: 0 to 1, from where the foot comes down. way: both feet once. run: 0 walks, 1 runs. bad: 0 to 1. While a foot is down it goes back exactly as fast as the body goes on. */
export function shamble(p, way, run, bad) {
  const d = lerp(lerp(0.64, 0.45, bad), lerp(0.44, 0.4, bad), run), go = way * d, front = go * lerp(lerp(0.47, 0.24, bad), 0.44, run), rise = lerp(lerp(0.5, 0.34, bad), 0.75, run), land = -0.14 * (1 - bad), q = p < d ? p / d : (p - d) / (1 - d); let z, t, up = 0;
  if (p < d) { z = front - go * q; t = land * (1 - smooth(0, 0.16, q)) + rise * smooth(0.55, 1, q); }
  else { const k = smooth(0, 1, q); z = front - go + go * k; t = lerp(rise, land, smooth(lerp(0.25, 0.7, bad * (1 - run)), 1, q)); up = Math.sin(q * Math.PI) * lerp(lerp(0.055, 0.008, bad), lerp(0.15, 0.1, bad), run); }
  step.on = p < d; step.tilt = t; step.y = (t > 0 ? -down('ball', t) : -down('heel', t)) + up; step.z = z + 0.13 - ahead('ball', t); return step;
}
