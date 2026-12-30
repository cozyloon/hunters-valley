// The dead that are not like the others: hounds, the burning one, the hornet carrier, the iron-ribbed one and the drowned.
// Also what gives a hunter away: crows, broken glass and strings of tins. No graphics or sound here.
import { clamp } from './math.js';
const DT = 1 / 60, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };

/** Hit areas of those that are not shaped like a man of ordinary size. head: forward, up, radius (then the same while it hunts). parts: zone, forward, lowest, highest, radius. The picture keeps to them. */
export const SHAPE = {
  hound: { head: [[0.6, 0.7, 0.145], [0.66, 0.64, 0.145]], rods: [['body', 0, 0.58, 0.32, 0, 0.6, -0.36, 0.165], ['body', 0, 0.62, 0.3, 0, 0.68, 0.56, 0.1]], parts: [['legs', 0.26, 0, 0.46, 0.14], ['legs', -0.3, 0, 0.46, 0.15]] },
  iron: { man: 1, head: [[0.2, 2.07, 0.19], [0.34, 1.98, 0.19]], parts: [] }, // the shape of a man, larger
};
/** The leeches of an iron-ribbed one lie around the place where it woke. Everybody can work out where. */
export const leech = (o, i) => { const a = o.id * 1.7 + i * 1.05, r = 3 + ((o.id * 7 + i * 5) % 9) * 0.5; return [o.bx + Math.cos(a) * r, o.bz + Math.sin(a) * r]; };

/** T: what the hunt lends: { S, D, yard, space, say, noise, spot, hurt, eye }. */
export function makeBeasts(T) {
  const { S, D, yard, space, say, noise, spot, hurt, eye } = T, wet = (x, z) => yard.water !== undefined && space.ground(x, z) < yard.water - 0.45, men = () => S.men.filter(m => m.alive && !m.away); let ids = 1;

  /** The burning one is opened by anything sharp. What is inside comes out at once, and it burns until it falls. */
  function burst(o, by) {
    const K = D.dead.pyre; if (o.burn > 0 || o.st === 'gone') return; o.burn = K.burns; o.by = by; o.lit = true; say('burst', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); noise(o.x, o.z, 40);
    for (const m of men()) { const d = Math.hypot(m.x - o.x, m.z - o.z); if (d < K.burst && Math.abs(m.y - o.y) < 2 && space.sees(o.x, o.y + 1.1, o.z, m.x, eye(m) - 0.4, m.z)) { hurt(m, K.heat * (1 - 0.5 * d / K.burst), o.x, o.z, { how: 'dead', what: 'pyre' }); light(m); } }
  }
  const light = m => { if (!m.alive) return; if (m.burn <= 0) say('alight', { i: m.i }); m.burn = Math.max(m.burn, D.harm.burnFor * 0.7); };
  /** Runs before the ordinary mind of a dead one. True: this one is done for now. */
  function first(o) {
    if (o.kind === 'drowned') { drowned(o); return true; }
    if (o.kind === 'pyre' && o.burn > 0) { o.lit = true; if (S.t % 6 === 0) for (const m of men()) if (Math.hypot(m.x - o.x, m.z - o.z) < 1.25 && Math.abs(m.y - o.y) < 1.5) light(m); if (yard.water !== undefined && o.y < yard.water - 0.3) o.burn = 0.001; }
    if (o.pen) { if (o.st !== 'hit') { guard(o); return true; } if (o.t > o.stun) { o.st = 'idle'; o.t = 0; } return o.st !== 'hit'; }
    if (o.kind === 'iron' && (S.t + o.id) % 6 === 0) leeches(o); if (o.kind === 'swarm' && o.st === 'chase') send(o); return false;
  }
  /** Hounds behind a fence do nothing but bark, and everything hears it. */
  function guard(o) {
    if (o.st !== 'idle') { o.st = 'idle'; o.t = 0; } if ((o.t + o.id * 5) % 12 && !o.angry) return; let b = null, bd = 13; for (const m of men()) { const d = Math.hypot(m.x - o.x, m.z - o.z); if (d < Math.min(bd, m.low > 0.5 ? 6 : 13)) { bd = d; b = m; } } if (!b) { o.angry = 0; return; }
    if (!o.angry) { o.angry = 1; o.bark = 0; } const off = wrap(Math.atan2(-(b.x - o.x), -(b.z - o.z)) - o.yaw); o.yaw = wrap(o.yaw + clamp(off, -0.09, 0.09)); if (--o.bark < 0) { o.bark = 34 + S.rand() * 40 | 0; say('bark', { id: o.id, x: o.x, y: o.y + 0.7, z: o.z }); noise(o.x, o.z, 45); }
  }
  function leeches(o) { const K = D.dead.iron; for (const m of men()) { if (!m.ground || Math.abs(m.x - o.bx) > 8 || Math.abs(m.z - o.bz) > 8 || S.t < (m.sucked || 0)) continue; for (let i = 0; i < K.leeches; i++) { const [x, z] = leech(o, i); if (Math.hypot(m.x - x, m.z - z) > 0.5) continue; m.sucked = S.t + 200; m.venom = Math.max(m.venom, 1.5); say('leech', { i: m.i, x, y: m.y, z }); if (o.st !== 'gone') spot(o, m.i); break; } } }
  function send(o) { const K = D.dead.swarm, m = S.men[o.foe]; if (!m || !m.alive || o.lost > 0.5 || o.t < 40 || S.t < (o.sent || 0) || S.swarms.some(s => s.by === o.id)) return; if (Math.hypot(m.x - o.x, m.z - o.z) > 26) return; o.sent = S.t + K.send * 60; S.swarms.push({ id: ids++, x: o.x, y: o.y + 1.6, z: o.z, foe: o.foe, by: o.id, t: K.life, sting: 0.4, n: K.cuts, off: 0 }); say('swarm', { id: o.id, x: o.x, y: o.y + 1.6, z: o.z }); }
  /** The end of a swarm, or of a part of it. The carrier needs its time before it can send another. */
  function thin(s, n, how, by = -1) { s.n -= n; const o = S.dead.find(q => q.id === s.by), end = s.n <= 0; if (end && o) o.sent = S.t + D.dead.swarm.send * 60; say('swarmed', { id: s.id, x: s.x, y: s.y, z: s.z, how, n: Math.max(0, s.n), by }); return !end; }
  /** A blade through the air. Every cut takes a part of the swarm and drives the rest off for a moment, so it has to be done more than once. */
  function cut(m, n, reach) { const c = Math.cos(m.pitch), X = -Math.sin(m.yaw) * c, Y = Math.sin(m.pitch), Z = -Math.cos(m.yaw) * c; S.swarms = S.swarms.filter(s => { const x = s.x - m.x, y = s.y - eye(m), z = s.z - m.z, d = Math.hypot(x, y, z) || 1e-6; if (d > reach + 0.45 || d > 0.35 && (x * X + y * Y + z * Z) / d < 0.45 || !space.sees(m.x, eye(m), m.z, s.x, s.y, s.z)) return true; s.off = 0.8; s.sting = Math.max(s.sting, 0.9); return thin(s, n, 'blade', m.i); }); }
  /** An explosion or a flame close by leaves nothing of it. */
  function singe(x, y, z, r) { S.swarms = S.swarms.filter(s => Math.hypot(s.x - x, s.y - y, s.z - z) > r || thin(s, 99, 'fire')); }
  /** Hornets fly at whoever they were sent at, and hang before the face. They die with their carrier, by the blade, in fire, or when they are tired. */
  function swarms() {
    if (!S.swarms.length) return; const K = D.dead.swarm; S.swarms = S.swarms.filter(s => {
      const m = S.men[s.foe], o = S.dead.find(q => q.id === s.by); s.t -= DT; if (s.t <= 0 || !o || o.st === 'gone' || !m || !m.alive || m.away) return false; if (S.fires.some(f => Math.hypot(f.x - s.x, f.z - s.z) < 1.9 && Math.abs(f.y + 0.8 - s.y) < 2) || S.dead.some(q => q.kind === 'pyre' && q.burn > 0 && q.st !== 'gone' && Math.hypot(q.x - s.x, q.z - s.z) < 1.5)) return thin(s, 99, 'fire');
      if (s.off > 0) s.off -= DT; const w = S.t * 0.05 + s.id, a = m.yaw + Math.sin(S.t * 0.021 + s.id) * 0.7, r = s.off > 0 ? 2 : 0.8, X = m.x - Math.sin(a) * r - s.x, Y = eye(m) - 0.12 - s.y, Z = m.z - Math.cos(a) * r - s.z, d = Math.hypot(X, Y, Z) || 1, v = Math.min(d, (s.off > 0 ? 2.6 : K.fly) * DT), near = Math.hypot(m.x - s.x, eye(m) - s.y, m.z - s.z); s.x += X / d * v + Math.cos(w) * 0.012; s.y += Y / d * v + Math.sin(w * 1.7) * 0.006; s.z += Z / d * v + Math.sin(w) * 0.012;
      if (near < 1.15 && !(s.off > 0) && (s.sting -= DT) <= 0) { s.sting = 0.85; hurt(m, K.stings, s.x, s.z, { how: 'dead', what: 'swarm' }); m.venom = Math.max(m.venom, K.venom); } return true; });
  }
  /** Lies on the bottom, and never leaves the water. */
  function drowned(o) {
    const K = D.dead.drowned, back = () => { o.st = 'idle'; o.t = 0; o.foe = -1; o.sp = 0; }; o.burn = 0;
    if (o.st === 'gone') { if (o.t > K.again * 60 && S.t % 60 === 0 && !men().some(m => Math.hypot(m.x - o.bx, m.z - o.bz) < 28)) { o.x = o.bx; o.z = o.bz; o.y = space.floor(o.x, o.z, 0); o.hp = K.health; o.fall = null; o.up = 1; o.venom = o.cut = 0; back(); } return; }
    if (o.venom > 0 || o.cut > 0) { for (const h of ['venom', 'cut']) if (o[h] > 0) { o[h] -= DT; o.hp -= D.harm[h] * DT; } if (o.hp <= 0) { o.st = 'gone'; o.t = 0; o.fall = { x: 0, z: 1, y: o.y, k: 4, n: 0.3, h: 1.2 }; if (S.men[o.by]) S.men[o.by].kills++; say('burnt', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); return; } }
    if (o.st === 'idle' || o.st === 'seek' || o.st === 'roam') { o.st = 'idle'; o.up = Math.min(1, o.up + DT / 0.9); if ((o.t + o.id) % 6) return; for (const m of men()) { const d = Math.hypot(m.x - o.x, m.z - o.z); if (m.y < yard.water - 0.25 && d < (m.speed < 0.3 ? 3 : m.low > 0.5 ? 5 : K.see) && Math.hypot(m.x - o.bx, m.z - o.bz) < 24) { o.st = 'chase'; o.t = 0; o.foe = m.i; o.lost = 0; say('surface', { id: o.id, x: o.x, y: yard.water, z: o.z }); break; } } return; }
    if (o.st === 'hit') { if (o.t > o.stun) { o.st = 'chase'; o.t = 10; } return; } o.up = Math.max(0, o.up - DT / 0.45);
    const m = S.men[o.foe]; if (!m || !m.alive || m.away || Math.hypot(o.x - o.bx, o.z - o.bz) > 30) { back(); return; } const X = m.x - o.x, Z = m.z - o.z, d = Math.hypot(X, Z), off = wrap(Math.atan2(-X, -Z) - o.yaw); o.yaw = wrap(o.yaw + clamp(off, -6 * DT, 6 * DT));
    if (m.y > yard.water - 0.1) { if ((o.lost += DT) > 2.5) { back(); return; } } else o.lost = 0; let want = 0;
    if (o.st === 'chase') { want = o.t < 14 ? 0 : K.chase; if (d < K.reach * 0.85 && Math.abs(m.y - o.y) < 1.5) { o.st = 'swing'; o.t = 0; say('lunge', { id: o.id, x: o.x, y: o.y + 1.4, z: o.z }); } }
    else { want = o.t < K.windup * 50 ? K.chase * 0.5 : 0; if (o.t === Math.round(K.windup * 60)) { if (d < K.reach && Math.abs(m.y - o.y) < 1.6) { hurt(m, K.damage, o.x, o.z, { how: 'dead', what: 'drowned' }); if (m.alive) m.caught = Math.max(m.caught, K.hold); } else say('miss', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); } if (o.t > K.swing * 60) { o.st = 'chase'; o.t = 14; } }
    o.sp += (want - o.sp) * 0.12; if (d > 0.8 && o.sp > 0.01) { const x = o.x + X / d * o.sp * DT, z = o.z + Z / d * o.sp * DT; if (wet(x, z)) { o.x = x; o.z = z; } else o.sp = 0; } space.push(o, 0.28, 1.6); o.y += (space.floor(o.x, o.z, o.y) - o.y) * 0.2;
  }

  // --- what gives a hunter away ---
  const L = yard.scares || []; for (let i = 0; i < L.length; i++) S.off[i] = 0;
  const alarm = (i, r, wait) => { const s = L[i]; S.off[i] = S.t + wait * 60; say('scare', { id: i, what: s.k, x: s.x, y: s.y, z: s.z }); noise(s.x, s.z, r); };
  /** A step was made at this place. */
  function tread(m) { for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.k === 'glass' && Math.abs(s.x - m.x) < 1.1 && Math.abs(s.z - m.z) < 1.1 && Math.abs(s.y - m.y) < 0.6 && S.t >= S.off[i]) alarm(i, m.low > 0.5 ? D.scare.creep : D.scare.glass, 0.2); } }
  function shot(x, z) { for (let i = 0; i < L.length; i++) if (L[i].k === 'crows' && S.t >= S.off[i] && Math.hypot(L[i].x - x, L[i].z - z) < D.scare.shot) alarm(i, D.scare.crows, D.scare.back); }
  function scares() {
    if (!L.length || S.t % 4) return; for (const m of S.men) { if (!m.alive || m.away || m.speed < 0.2) continue; for (let i = 0; i < L.length; i++) { const s = L[i]; if (s.k === 'glass' || S.t < S.off[i] || Math.abs(s.x - m.x) > 14 || Math.abs(s.z - m.z) > 14) continue; const d = Math.hypot(s.x - m.x, s.z - m.z);
      if (s.k === 'crows') { if (d < (m.sprint ? 13 : m.low > 0.5 ? 4 : 8.5)) alarm(i, D.scare.crows, D.scare.back); } else if (d < 1.3) { const c = Math.cos(s.a), q = Math.sin(s.a), u = (m.x - s.x) * c - (m.z - s.z) * q, v = (m.x - s.x) * q + (m.z - s.z) * c; if (Math.abs(u) < 1.2 && Math.abs(v) < 0.4 && !(m.low > 0.5 && m.speed < 1)) alarm(i, D.scare.tins, 3); } } }
  }
  return { first, burst, swarms, scares, tread, shot, cut, singe };
}
