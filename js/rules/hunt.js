// The hunt itself: hunters, guns, bullets, and the dead. One call of step() is 1/60 second.
// No graphics, sound or clock here, so the match server can run the same file. What happened is listed in S.ev for whoever draws and plays it.
import { rng, clamp } from './math.js';

export const DT = 1 / 60;
export const B = { FIRE: 1, AIM: 2, RELOAD: 4, BUTT: 8, JUMP: 16, CROUCH: 32, SPRINT: 64, USE: 128, AID: 256, ONE: 512, TWO: 1024, THREE: 2048 };
export const SLOTS = ['rifle', 'revolver', 'knife'];
const wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
/** Where the head of a dead one is, seen from its feet: forward and up. The picture keeps to this. */
export const HEAD = { idle: [0.10, 1.54], walk: [0.16, 1.52], chase: [0.24, 1.48], r: 0.165 };

export function makeHunt({ yard, space, D, seed = 1, dead = true }) {
  const h = D.hunter, S = { t: 0, rand: rng(seed), men: [], dead: [], shots: [], finds: yard.finds.map((f, id) => ({ ...f, id })), ev: [], over: '' };
  let ids = 0; if (dead) for (const [x, z, kind] of yard.dead) addDead(x, z, kind);
  function addDead(x, z, kind, yaw = S.rand() * 6.283) { const k = D.dead[kind], z0 = { id: ids++, kind, x, y: space.floor(x, z, 1), z, yaw, st: 'idle', t: S.rand() * 200 | 0, hp: k.health, sp: 0, pace: 0.88 + S.rand() * 0.26, tx: x, tz: z, hx: x, hz: z, lost: 0, moan: S.rand() * 500 | 0, look: ids, foe: -1, stun: 0, side: S.rand() < 0.5 ? -1 : 1 }; S.dead.push(z0); return z0; }
  function addMan(p = yard.start) {
    const m = { i: S.men.length, x: p.x, y: space.floor(p.x, p.z, 1), z: p.z, vx: 0, vy: 0, vz: 0, yaw: p.yaw || 0, pitch: 0, low: 0, ground: true, alive: true, bars: [...h.bars], hp: h.bars.reduce((a, b) => a + b), sta: h.stamina, rest: 0, calm: 0, slot: 0, next: 0, act: 'draw', at: 0, aim: 0, was: 0, aid: h.aid, guns: { rifle: { mag: D.guns.rifle.mag, spare: D.guns.rifle.spare, shut: 1 }, revolver: { mag: D.guns.revolver.mag, spare: D.guns.revolver.spare, shut: 1 } }, walked: 0, speed: 0, sprint: false, near: null, fell: 0, kills: 0, heads: 0, fired: 0, hits: 0, hurt: 0 };
    m.max = m.hp; S.men.push(m); return m;
  }
  const say = (k, o) => { S.ev.push({ k, ...o }); };

  /** Something was heard at (x, z). */
  function noise(x, z, r, who = -1) { for (const o of S.dead) { if (o.st === 'gone' || o.st === 'chase' || o.st === 'hit') continue; const d = Math.hypot(o.x - x, o.z - z); if (d > r) continue; const off = d * 0.12; if (who >= 0 && d < Math.min(4, r * 0.5)) { spot(o, who); continue; } o.tx = x + (S.rand() - 0.5) * off * 2; o.tz = z + (S.rand() - 0.5) * off * 2; if (o.st !== 'seek') { o.st = 'seek'; o.t = -(S.rand() * 40 | 0) - 8; say('moan', { id: o.id, x: o.x, y: o.y + 1.5, z: o.z, v: 1 }); } o.lost = 0; } }
  function spot(o, i) { if (o.st === 'gone') return; if (o.st !== 'chase' && o.st !== 'swing' && o.st !== 'hit') { o.st = 'chase'; o.t = 0; say('roar', { id: o.id, x: o.x, y: o.y + 1.5, z: o.z }); } o.foe = i; o.lost = 0; }

  // --- hunters ---
  function man(m, inp) {
    if (!m.alive) { m.fell++; return; } const b = inp.b, hit = b & ~m.was; m.was = b; m.yaw = inp.yaw; m.pitch = clamp(inp.pitch, -1.5, 1.5);
    const gunKey = SLOTS[m.slot], gun = D.guns[gunKey], g = m.guns[gunKey];
    // standing, crouching and running
    const wantLow = b & B.CROUCH || m.low > 0.5 && space.roof(m.x, m.z, m.y + h.low) < m.y + h.tall; m.low = clamp(m.low + (wantLow ? 1 : -1) * DT * 6); const tall = h.tall + (h.low - h.tall) * m.low;
    let mx = clamp(inp.mx, -1, 1), mz = clamp(inp.mz, -1, 1), l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; l = 1; } const busy = m.act === 'load' || m.act === 'aid' || m.act === 'chop';
    m.sprint = !!(b & B.SPRINT) && mz > 0.5 && m.low < 0.3 && m.aim < 0.3 && !busy && !(b & B.AIM && m.slot < 2) && (m.sprint ? m.sta > 0 : m.sta > 12); const back = mz < 0 ? 0.82 : 1;
    const top = (m.sprint ? h.sprint : m.low > 0.5 ? h.crouch : m.aim > 0.4 ? h.aim : busy ? h.walk * 0.72 : h.walk) * back, sn = Math.sin(m.yaw), cs = Math.cos(m.yaw), wx = (mx * cs - mz * sn) * top, wz = (-mx * sn - mz * cs) * top, k = 1 - Math.exp(-(m.ground ? (l ? 11 : 14) : 2) * DT); m.vx += (wx - m.vx) * k; m.vz += (wz - m.vz) * k;
    if (hit & B.JUMP && m.ground && m.sta >= h.jumpCost && m.low < 0.5) { m.vy = h.jump; m.ground = false; tire(m, h.jumpCost); say('jump', { i: m.i, x: m.x, y: m.y, z: m.z }); }
    const ox = m.x, oz = m.z; m.x += m.vx * DT; m.z += m.vz * DT; m.vy -= h.gravity * DT; m.y += m.vy * DT; if (space.push(m, h.wide, tall)) { const vx = (m.x - ox) / DT, vz = (m.z - oz) / DT, a = Math.hypot(m.vx, m.vz), c = Math.hypot(vx, vz); if (c < a) { m.vx = vx; m.vz = vz; } }
    for (const o of S.dead) { if (o.st === 'gone' || Math.abs(o.y - m.y) > 1.5) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz); if (d < 0.62 && d > 1e-4) { const q = (0.62 - d) / d; m.x += dx * q * 0.7; m.z += dz * q * 0.7; o.x -= dx * q * 0.3; o.z -= dz * q * 0.3; space.push(m, h.wide, tall); } }
    const lim = yard.half - h.wide; m.x = clamp(m.x, -lim, lim); m.z = clamp(m.z, -lim, lim);
    const f = space.floor(m.x, m.z, m.y); if (m.vy > 0) { const c = space.roof(m.x, m.z, m.y + tall - 0.1); if (m.y + tall > c) { m.y = c - tall; m.vy = 0; } }
    if (m.y <= f || m.ground && m.vy <= 0 && m.y - f < 0.5) { if (!m.ground) { say('land', { i: m.i, x: m.x, y: f, z: m.z, v: -m.vy, on: under(m, f) }); noise(m.x, m.z, h.noise.land, m.i); if (m.vy < -9) hurt(m, (-m.vy - 9) * 9, m.x, m.z); } m.y = f; m.vy = 0; m.ground = true; } else m.ground = false;
    const sp = Math.hypot(m.x - ox, m.z - oz) / DT; m.speed = sp; if (m.ground) { m.walked += sp * DT; const len = m.sprint ? 2.2 : m.low > 0.5 ? 1.3 : m.aim > 0.4 ? 1.35 : 1.75; if (m.walked > len) { m.walked = 0; const v = m.sprint ? 'sprint' : m.low > 0.5 || m.aim > 0.4 ? 'crouch' : 'walk'; say('step', { i: m.i, x: m.x, y: m.y, z: m.z, v, on: under(m, f) }); noise(m.x, m.z, h.noise[v], m.i); } }
    if (m.sprint && sp > 3) tire(m, h.sprintCost * DT, 0.6); else if (m.rest > 0) m.rest -= DT; else m.sta = Math.min(h.stamina, m.sta + h.staminaRate * DT);
    // health comes back only inside the bar that is still partly full
    m.calm += DT; if (m.calm > h.barWait) { const i = openBar(m); if (i >= 0 && m.bars[i] > 0 && m.bars[i] < h.bars[i]) { m.bars[i] = Math.min(h.bars[i], m.bars[i] + h.barRate * DT); total(m); } }
    // what lies within reach
    m.near = null; let bd = 1.9; for (const o of S.finds) { const d = Math.hypot(o.x - m.x, o.y - m.y - 0.9, o.z - m.z); if (d < bd) { bd = d; m.near = o; } } if (hit & B.USE && m.near) { const o = m.near, full = o.k === 'aid' ? m.aid >= h.aid : D.guns.rifle.spare <= m.guns.rifle.spare && D.guns.revolver.spare <= m.guns.revolver.spare; if (full) say('full', { i: m.i }); else { if (o.k === 'aid') m.aid = Math.min(h.aid, m.aid + 1); else for (const q of ['rifle', 'revolver']) m.guns[q].spare = Math.min(D.guns[q].spare, m.guns[q].spare + (q === 'rifle' ? 12 : 10)); S.finds = S.finds.filter(q => q !== o); m.near = null; say('find', { i: m.i, what: o.k, id: o.id }); } }

    // hands
    m.at += DT; const pick = hit & B.ONE ? 0 : hit & B.TWO ? 1 : hit & B.THREE ? 2 : -1; if (pick >= 0 && pick !== (m.act === 'stow' ? m.next : m.slot)) { m.next = pick; start(m, 'stow'); }
    const free = !m.act, aiming = !!(b & B.AIM) && m.slot < 2 && !m.sprint && (free || m.act === 'cycle' || m.act === 'shot'); if (gun) m.aim = clamp(m.aim + (aiming ? 1 : -1.25) * DT / gun.aimTime); else m.aim = 0;
    switch (m.act) {
      case 'stow': if (m.at > 0.22) { m.slot = m.next; start(m, 'draw'); say('draw', { i: m.i, slot: m.slot }); } break;
      case 'draw': if (m.at > (gun ? gun.draw : D.knife.draw)) start(m, ''); break;
      case 'shot': if (m.at > 0.13) { if (gunKey === 'rifle') { start(m, 'cycle'); say('cycle', { i: m.i, gun: gunKey }); } else start(m, 'cycle'); } break;
      case 'cycle': if (m.at > gun.cycle - 0.13) start(m, ''); break;
      case 'load': { const T = m.at; if (m.stage === 0 && T > gun.open) { m.stage = 1; m.at = 0; } else if (m.stage === 1) { if (T > gun.insert) { g.mag++; g.spare--; m.at = 0; say('insert', { i: m.i, gun: gunKey, x: m.x, y: m.y, z: m.z }); noise(m.x, m.z, h.noise.reload, m.i); if (g.mag >= gun.mag || !g.spare || m.stop) { m.stage = 2; } } else if (m.stop && T < gun.insert * 0.35) { m.stage = 2; m.at = 0; } } else if (m.stage === 2 && T > gun.close) start(m, ''); if (hit & (B.FIRE | B.AIM) || b & B.SPRINT && mz > 0.5) m.stop = 1; break; }
      case 'aid': if (m.at > h.aidTime) { m.aid--; let n = h.aidHeals; for (let i = 0; i < m.bars.length && n > 0; i++) { const q = Math.min(n, h.bars[i] - m.bars[i]); m.bars[i] += q; n -= q; } total(m); start(m, ''); say('healed', { i: m.i }); } else if (hit & (B.FIRE | B.AIM)) start(m, ''); break;
      case 'slash': case 'chop': case 'butt': { const w = m.act === 'butt' ? D.butt : D.knife[m.act]; if (!m.struck && m.at >= w.at) { m.struck = 1; strike(m, w, m.act === 'butt' ? gun.butt : w.damage); } if (m.at > w.time) start(m, ''); break; }
    }
    if (!m.act) {
      if (gun) {
        if (hit & B.FIRE) { if (m.sprint) { /* the gun is down while running */ } else if (g.mag > 0) shoot(m, gunKey, gun, g); else { say('dry', { i: m.i }); if (g.spare) load(m); } }
        else if (hit & B.RELOAD && g.mag < gun.mag && g.spare > 0) load(m); else if (hit & B.BUTT && m.sta > 5) { start(m, 'butt'); tire(m, D.butt.cost); say('swing', { i: m.i, v: 0 }); }
      } else if (hit & (B.FIRE | B.BUTT) && m.sta > 5) { start(m, 'slash'); m.swing = (m.swing || 0) ^ 1; tire(m, D.knife.slash.cost); say('swing', { i: m.i, v: 0 }); } else if (hit & B.AIM && m.sta > 5) { start(m, 'chop'); tire(m, D.knife.chop.cost); say('swing', { i: m.i, v: 1 }); }
      if (!m.act && hit & B.AID) { if (m.aid > 0 && m.hp < m.max - 0.5) { start(m, 'aid'); say('aid', { i: m.i }); } else say('full', { i: m.i }); }
    }
  }
  const start = (m, a) => { m.act = a; m.at = 0; m.struck = 0; m.stage = 0; m.stop = 0; }, load = m => { start(m, 'load'); say('open', { i: m.i, gun: SLOTS[m.slot] }); }, tire = (m, n, wait = h.staminaWait) => { m.sta = Math.max(0, m.sta - n); m.rest = Math.max(m.rest, wait); }, total = m => { m.hp = m.bars.reduce((a, b) => a + b); }, openBar = m => { for (let i = 0; i < m.bars.length; i++) if (m.bars[i] < h.bars[i]) return i; return -1; };
  function under(m, f) { if (f - space.ground(m.x, m.z) < 0.02) return yard.path(m.x, m.z) > 0.5 ? 'gravel' : 'earth'; for (const o of space.here(m.x, m.z)) if (Math.abs(o.y1 - f) < 0.02 && space.away(o, m.x, m.z) < 0.2) return o.m; return 'earth'; }
  const eye = m => m.y + h.eye + (h.eyeLow - h.eye) * m.low;
  function hurt(m, n, x, z) { if (!m.alive) return; m.calm = 0; m.hurt += n; for (let i = m.bars.length - 1; i >= 0 && n > 0; i--) { const q = Math.min(n, m.bars[i]); m.bars[i] -= q; n -= q; } total(m); say('hurt', { i: m.i, x, z, hp: m.hp }); if (m.act === 'aid') start(m, ''); if (m.hp <= 0.001) { m.alive = false; m.fell = 0; S.over = S.men.some(o => o.alive) ? '' : 'lost'; say('fell', { i: m.i }); } }

  function shoot(m, key, gun, g) {
    g.mag--; m.fired++; start(m, 'shot'); const wide = (gun.hip + (gun.aimed - gun.hip) * m.aim + gun.moving * Math.min(1, m.speed / 4) * (0.35 + 0.65 * (1 - m.aim)) + (m.ground ? 0 : 2)) * Math.PI / 180, q = Math.sqrt(S.rand()) * wide * 0.7, a = S.rand() * 6.283, yaw = m.yaw + Math.cos(a) * q, pitch = m.pitch + Math.sin(a) * q, c = Math.cos(pitch);
    S.shots.push({ x: m.x, y: eye(m), z: m.z, vx: -Math.sin(yaw) * c * gun.speed, vy: Math.sin(pitch) * gun.speed, vz: -Math.cos(yaw) * c * gun.speed, gone: 0, gun, by: m.i }); say('shot', { i: m.i, gun: key, x: m.x, y: eye(m), z: m.z, left: g.mag }); noise(m.x, m.z, gun.noise);
  }
  /** Distance of the closest approach between a segment and a standing line of the body. Returns how far along the segment, or -1. */
  function pass(x, y, z, dx, dy, dz, len, cx, y0, y1, cz, r) {
    // step in to the nearest point in the flat, then check the height
    const A = dx * dx + dz * dz, px = x - cx, pz = z - cz; if (A < 1e-8) return -1; const Bq = px * dx + pz * dz, C = px * px + pz * pz - r * r, Dq = Bq * Bq - A * C; if (Dq < 0) return -1; const t = Math.max(0, (-Bq - Math.sqrt(Dq)) / A); if (t > len) return -1; const h1 = y + dy * t; if (h1 >= y0 && h1 <= y1) return t; const t2 = (-Bq + Math.sqrt(Dq)) / A, hy = dy > 0 ? y0 : y1, tt = Math.abs(dy) > 1e-6 ? (hy - y) / dy : -1; return tt > t && tt < Math.min(t2, len) ? tt : -1;
  }
  function headOf(o) { const p = HEAD[o.st === 'chase' || o.st === 'swing' ? 'chase' : o.st === 'seek' || o.st === 'roam' ? 'walk' : 'idle']; return [o.x - Math.sin(o.yaw) * p[0], o.y + p[1], o.z - Math.cos(o.yaw) * p[0]]; }
  /** What part of whom a line meets first. */
  const T = { o: null, t: 0, zone: '' };
  function meet(x, y, z, dx, dy, dz, len, fat = 0) {
    T.o = null; T.t = len; for (const o of S.dead) {
      if (o.st === 'gone' || Math.hypot(o.x - x, o.z - z) > len + 1.2) continue; const [hx, hy, hz] = headOf(o), px = x - hx, py = y - hy, pz = z - hz, b = px * dx + py * dy + pz * dz, r = HEAD.r + fat, c = px * px + py * py + pz * pz - r * r, q = b * b - c, th = q >= 0 && -b - Math.sqrt(q) >= 0 ? -b - Math.sqrt(q) : -1;
      if (th >= 0 && th < T.t) { T.o = o; T.t = th; T.zone = 'head'; } const tb = pass(x, y, z, dx, dy, dz, len, o.x - Math.sin(o.yaw) * 0.05, o.y + 0.86, o.y + 1.42, o.z - Math.cos(o.yaw) * 0.05, 0.225 + fat); if (tb >= 0 && tb < T.t) { T.o = o; T.t = tb; T.zone = 'body'; } const tl = pass(x, y, z, dx, dy, dz, len, o.x, o.y, o.y + 0.86, o.z, 0.19 + fat); if (tl >= 0 && tl < T.t) { T.o = o; T.t = tl; T.zone = 'legs'; }
    } return T.o;
  }
  function wound(o, n, zone, by, dx, dz, x, y, z, how) {
    const m = S.men[by], d = n * D.zones[zone]; o.hp -= d; if (m) m.hits++; const kill = o.hp <= 0; say('wound', { id: o.id, zone, kill, x, y, z, dx, dz, how, i: by });
    if (kill) { o.st = 'gone'; o.t = 0; o.fall = { x: dx, z: dz, head: zone === 'head', y: o.y }; if (m) { m.kills++; if (zone === 'head') m.heads++; } if (S.dead.every(q => q.st === 'gone') && !S.over) S.over = 'won'; return; }
    if (n > 20 && (zone !== 'legs' || S.rand() < 0.6)) { o.st = 'hit'; o.t = 0; o.stun = zone === 'legs' ? 52 : 34; o.foe = by; o.push = Math.min(1.6, n * 0.012); o.px = dx; o.pz = dz; } else { if (o.st === 'hit') o.foe = by; else spot(o, by); }
  }
  function strike(m, w, n) {
    const c = Math.cos(m.pitch), dx = -Math.sin(m.yaw) * c, dy = Math.sin(m.pitch), dz = -Math.cos(m.yaw) * c, y = eye(m), wall = space.ray(m.x, y, m.z, dx, dy, dz, w.reach), far = wall ? wall.t : w.reach, wx = wall && wall.x, wy = wall && wall.y, wz = wall && wall.z, wm = wall && wall.m; const nrm = wall && [wall.nx, wall.ny, wall.nz];
    // a blade is wide: it is tried straight ahead, then a little to both sides
    for (const a of [0, 0.16, -0.16, 0.32, -0.32]) { const s = Math.sin(a), q = Math.cos(a), X = dx * q - dz * s, Z = dz * q + dx * s, o = meet(m.x, y, m.z, X, dy, Z, far, 0.07); if (!o) continue; const t = T.t, zone = T.zone === 'head' && a ? 'body' : T.zone, calm = o.st === 'idle' || o.st === 'roam', back = calm && Math.sin(o.yaw) * dx + Math.cos(o.yaw) * dz < -0.3; wound(o, n * (back && w !== D.butt ? D.knife.behind : 1), zone === 'head' ? 'body' : zone, m.i, dx, dz, m.x + X * t, y + dy * t, m.z + Z * t, 'blade'); noise(m.x, m.z, D.knife.noise); return; }
    if (wall) say('mark', { m: wm, x: wx, y: wy, z: wz, nx: nrm[0], ny: nrm[1], nz: nrm[2], how: 'blade' }); noise(m.x, m.z, D.knife.noise);
  }
  function fly() {
    const keep = []; for (const p of S.shots) { const v = Math.hypot(p.vx, p.vy, p.vz), dx = p.vx / v, dy = p.vy / v, dz = p.vz / v, len = v * DT, w = space.ray(p.x, p.y, p.z, dx, dy, dz, len), far = w ? w.t : len, o = meet(p.x, p.y, p.z, dx, dy, dz, far);
      if (o) { const d = p.gone + T.t, g = p.gun, k = clamp((d - g.full) / (g.none - g.full)), n = g.damage * (1 - k * (1 - g.least)); wound(o, n, T.zone, p.by, dx, dz, p.x + dx * T.t, p.y + dy * T.t, p.z + dz * T.t, 'shot'); continue; }
      if (w) { say('mark', { m: w.m, x: w.x, y: w.y, z: w.z, nx: w.nx, ny: w.ny, nz: w.nz, how: 'shot' }); noise(w.x, w.z, 9); continue; } p.x += dx * len; p.y += dy * len; p.z += dz * len; p.vy -= 9.8 * DT; p.gone += len; if (p.gone < 260) keep.push(p); } S.shots = keep;
  }

  // --- the dead ---
  function rise(o) {
    o.t++; if (o.st === 'gone') { if (o.t < 30 && o.fall) { const q = 1.4 * (1 - o.t / 30) * DT; o.x += o.fall.x * q; o.z += o.fall.z * q; space.push(o, 0.3, 0.6); } return; }
    const K = D.dead[o.kind], e = D.senses, foe = S.men[o.foe]; let want = 0, gx = 0, gz = 0, turn = 3;
    if ((o.t + o.id * 7) % 9 === 0 && o.st !== 'hit') for (const m of S.men) { if (!m.alive) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz), far = m.low > 0.5 ? e.seeLow : e.see; if (d > (o.st === 'chase' ? far * 1.6 : far)) continue; const face = d > 0.01 ? -(Math.sin(o.yaw) * dx + Math.cos(o.yaw) * dz) / d : 1; if (d > e.near * (m.low > 0.5 ? 0.55 : 1) && face < (o.st === 'chase' ? -0.3 : e.cone)) continue; if (!space.sees(o.x, o.y + 1.5, o.z, m.x, eye(m) - 0.15, m.z)) continue; if (!foe || !foe.alive || o.foe === m.i || d < Math.hypot(foe.x - o.x, foe.z - o.z) - 2) { spot(o, m.i); o.tx = m.x; o.tz = m.z; o.lost = 0; } }
    switch (o.st) {
      case 'idle': if (o.t > 260 + (o.id * 53) % 300) { const a = S.rand() * 6.283, r = 2 + S.rand() * 5, x = o.hx + Math.cos(a) * r, z = o.hz + Math.sin(a) * r; o.t = 0; if (Math.abs(x) < yard.half - 1 && Math.abs(z) < yard.half - 1 && space.walkable(x, z) && space.sees(o.x, o.y + 0.7, o.z, x, space.floor(x, z, o.y + 0.5) + 0.7, z)) { o.st = 'roam'; o.tx = x; o.tz = z; } } break;
      case 'roam': case 'seek': { const d = Math.hypot(o.tx - o.x, o.tz - o.z); if (o.t < 0) { turn = 2; gx = o.tx - o.x; gz = o.tz - o.z; break; } if (d < 0.8 || o.t > (o.st === 'roam' ? 900 : 2400)) { o.st = 'idle'; o.t = 0; o.hx = o.x; o.hz = o.z; break; } want = o.st === 'seek' ? K.walk * 1.7 : K.walk; break; }
      case 'chase': { if (!foe || !foe.alive) { o.st = 'idle'; o.t = 0; break; } o.lost += DT; const d = Math.hypot(foe.x - o.x, foe.z - o.z); if (o.lost < 1.2) { o.tx = foe.x; o.tz = foe.z; } if (o.lost > e.forget) { o.st = 'seek'; o.t = 0; break; } want = o.t < 22 ? 0 : K.chase; turn = 5; if (d < K.reach * 0.86 && Math.abs(foe.y - o.y) < 1.4 && o.lost < 0.6) { o.st = 'swing'; o.t = 0; say('lunge', { id: o.id, x: o.x, y: o.y + 1.4, z: o.z }); } else if (o.lost >= 1.2 && Math.hypot(o.tx - o.x, o.tz - o.z) < 0.9) { o.st = 'seek'; o.t = 0; } break; }
      case 'swing': { const w = K.windup * 60; if (foe && foe.alive) { gx = foe.x - o.x; gz = foe.z - o.z; } turn = o.t < w ? 4 : 0.6; want = o.t < w * 0.9 ? K.chase * 0.45 : 0; o.tx = o.x + gx; o.tz = o.z + gz; if (o.t === Math.round(w) && foe && foe.alive) { const d = Math.hypot(gx, gz), face = -(Math.sin(o.yaw) * gx + Math.cos(o.yaw) * gz) / (d || 1); if (d < K.reach && face > 0.5 && Math.abs(foe.y - o.y) < 1.5) hurt(foe, K.damage, o.x, o.z); else say('miss', { id: o.id, x: o.x, y: o.y + 1, z: o.z }); } if (o.t > K.swing * 60) { o.st = 'chase'; o.t = 22; } break; }
      case 'hit': { const q = Math.max(0, 1 - o.t / 14) * (o.push || 0) * DT * 4; o.x += o.px * q; o.z += o.pz * q; if (o.t > o.stun) { o.st = 'chase'; o.t = 22; o.lost = 0; } break; }
    }
    const near = want && Math.hypot(o.tx - o.x, o.tz - o.z) < 1.1; if (want) { if (near) { gx = o.tx - o.x; gz = o.tz - o.z; } else if (space.lead(o.x, o.z, o.tx, o.tz)) { gx = space.way[0]; gz = space.way[1]; } else { want = 0; if (o.st !== 'swing' && o.st !== 'chase') { o.st = 'idle'; o.t = 0; o.hx = o.x; o.hz = o.z; } } }
    let off = 0; if (gx || gz) { off = wrap(Math.atan2(-gx, -gz) - o.yaw); o.yaw = wrap(o.yaw + clamp(off, -turn * DT, turn * DT)); } const go = want * o.pace * clamp(1.25 - Math.abs(off)); o.sp += (go - o.sp) * (1 - Math.exp(-6 * DT)); if (o.sp > 0.01) { o.x -= Math.sin(o.yaw) * o.sp * DT; o.z -= Math.cos(o.yaw) * o.sp * DT; }
    for (const q of S.dead) { if (q === o || q.st === 'gone') continue; const dx = o.x - q.x, dz = o.z - q.z, d = Math.hypot(dx, dz); if (d < 0.7 && d > 1e-4) { const k = (0.7 - d) / d * 0.25; o.x += dx * k; o.z += dz * k; } }
    space.push(o, 0.28, 1.6); const f = space.floor(o.x, o.z, o.y); o.y += (f - o.y) * (1 - Math.exp(-16 * DT));
    if (--o.moan < 0) { o.moan = 260 + S.rand() * 620 | 0; if (o.st !== 'hit') say('moan', { id: o.id, x: o.x, y: o.y + 1.5, z: o.z, v: o.st === 'chase' ? 2 : 0 }); }
  }
  return { S, addMan, addDead, noise, meet, T, headOf, eye, step(inputs) { S.t++; S.ev.length = 0; S.men.forEach((m, i) => man(m, inputs[i])); fly(); for (const o of S.dead) rise(o); return S; } };
}
