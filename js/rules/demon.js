// Mahasohona, the giant of the graves. Its head sits backwards on its shoulders: what it runs at, it does not see well,
// and its back, where the face is, is where it can be hurt. It fears fire. No graphics or sound here.
import { clamp } from './math.js';
const DT = 1 / 60, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };

/** Hit areas from its feet up. The picture keeps to them. */
export const DEMON = { head: [0.37, 2.72, 0.31], chest: [0.12, 1.48, 2.5, 0.56], legs: [0, 0, 1.48, 0.42], arms: [0.1, 1.0, 2.25, 0.18, 0.72], left: [0.1, 1.0, 2.25, 0.18, -0.72], wide: 0.5, tall: 2.0 };
export function makeDemon({ S, space, D, say, hurt, noise, eye }) {
  const K = D.demon, [lx, lz, roam] = S.lair.lair, o = S.demon = { x: lx, y: space.floor(lx, lz, 1), z: lz, yaw: S.rand() * 6.28, st: 'lurk', t: 0, hp: K.health, max: K.health, sp: 0, foe: -1, tx: lx, tz: lz, lost: 0, charge: 4, stone: 3, hurtSum: 0, burn: 0, venom: 0, cut: 0, by: -1, afraid: 0, vx: 0, vz: 0, breath: 60, walked: 0, last: '', done: 0, rage: 0, left: 3 };
  const go = (st, extra) => { o.st = st; o.t = 0; o.done = 0; if (extra) Object.assign(o, extra); }, foe = () => { const m = S.men[o.foe]; return m && m.alive && !m.away ? m : null; }, at = h => ({ x: o.x, y: o.y + h, z: o.z }), wild = () => (o.rage > 0 ? 1.25 : 1);
  const faceTo = m => -(Math.sin(o.yaw) * (m.x - o.x) + Math.cos(o.yaw) * (m.z - o.z)) / (Math.hypot(m.x - o.x, m.z - o.z) || 1);
  function wake(i) { if (o.st === 'ash' || o.st === 'fall' || o.foe === i && o.st !== 'home') return; if (o.st === 'home' && !(S.men[i] && Math.hypot(S.men[i].x - lx, S.men[i].z - lz) < K.leash - 6)) return; /* on its way back it lets go of whoever stays outside its ground */ const calm = o.st === 'lurk' || o.st === 'home'; o.foe = i; o.lost = 0; if (calm) { go('roar'); say('demon', { what: 'roar', ...at(2) }); noise(o.x, o.z, 45); } }
  function hear(x, z, r, who) { if (who < 0 || o.st !== 'lurk' && o.st !== 'home') return; const d = Math.hypot(x - o.x, z - o.z); if (d < Math.min(r * 0.8, 38)) wake(who); }
  /** Damage from a direction. The back and the face behind take more, the front takes less. */
  function wound(n, zone, by, dx, dz, x, y, z, how) {
    if (o.st === 'ash' || o.st === 'fall') return; const behind = -(dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw)) > 0.25, slow = how === 'fire' || how === 'venom' || how === 'cut', k = (slow || how === 'trap' ? 1 : zone === 'arms' ? K.arms : zone === 'head' ? (behind ? K.face : K.skull) : behind ? K.back : K.front) * (o.rage > 0 ? K.tough : 1), d = n * k; o.hp -= d; const m = S.men[by]; if (m) m.hits++;
    if (!slow) { say('wound', { id: -1, demon: 1, zone, kill: o.hp <= 0, good: behind, x, y, z, dx, dz, how, i: by }); o.hurtSum += d; if (by >= 0) { if (!foe()) wake(by); o.lost = 0; } }
    if (o.hp <= 0) { go('fall', { hp: 0 }); say('demon', { what: 'die', ...at(1.6) }); S.task = 'banish'; const by2 = m || S.men[o.by]; if (by2) by2.demons++; return; }
    // every quarter of its strength that it loses makes it furious: faster, harder to hurt, and nothing makes it stagger
    if (o.hp < o.max * o.left / 4) { o.left--; while (o.left > 0 && o.hp < o.max * o.left / 4) o.left--; o.rage = K.rage; o.charge = Math.min(o.charge, 1); say('demon', { what: 'roar', ...at(2) }); noise(o.x, o.z, 45); }
    if (o.rage <= 0 && o.hurtSum > K.reel && !['reel', 'daze', 'roar'].includes(o.st)) { o.hurtSum = 0; go('reel'); say('demon', { what: 'pain', ...at(2) }); }
  }
  /** Iron jaws around its leg. */
  function caught() { if (o.st === 'ash' || o.st === 'fall') return; go('daze'); o.t = K.time.daze - K.caught; say('demon', { what: 'pain', ...at(2) }); }
  function ignite() { if (o.st === 'ash' || o.st === 'fall') return; if (o.burn <= 0) say('demon', { what: 'pain', ...at(2) }); o.burn = Math.max(o.burn, 4); if (o.afraid <= 0 && o.st !== 'daze') { go('burn'); o.afraid = 14; } }
  function afflict(harm, lasts, by) { o.by = by; if (harm === 'burn') { ignite(); return; } if (K[harm] > 0) { if (o[harm] <= 0) say('sick', { id: -1, what: harm, ...at(1.6) }); o[harm] = Math.max(o[harm], lasts); } else say('sick', { id: -1, what: 'none', ...at(1.6) }); }
  /** Everybody in front of it within reach. */
  function smash(reach, arc, n, bleed) { let any = false; for (const m of S.men) { if (!m.alive || m.away) continue; const d = Math.hypot(m.x - o.x, m.z - o.z); if (d > reach || Math.abs(m.y - o.y) > 1.8 || faceTo(m) < arc || !space.sees(o.x, o.y + 1.4, o.z, m.x, eye(m) - 0.3, m.z)) continue; any = true; const k = 6 / (d || 1); m.vx += (m.x - o.x) * k; m.vz += (m.z - o.z) * k; hurt(m, n, o.x, o.z, { how: 'demon', what: o.st }); if (bleed && m.alive) m.bleed = Math.max(m.bleed, bleed); } return any; }

  function step() {
    o.t += DT; o.charge -= DT; o.stone -= DT; o.afraid -= DT; o.rage -= DT; o.hurtSum = Math.max(0, o.hurtSum - 40 * DT); if (o.burn > 0) { o.burn -= DT; wound(K.fire * DT, 'body', -1, 0, 0, o.x, o.y + 1, o.z, 'fire'); }
    for (const h of ['venom', 'cut']) if (o[h] > 0) { o[h] -= DT; wound(K[h] * DT, 'body', -1, 0, 0, o.x, o.y + 1, o.z, h); }
    const m = foe(), d = m ? Math.hypot(m.x - o.x, m.z - o.z) : 99, W = wild(); let want = 0, tx = o.x, tz = o.z, turn = K.turn, look = null;
    if (o.st === 'ash') return; if (o.st === 'fall') { if (o.t > 2.4) go('ash'); return; }
    // what it notices
    if ((S.t & 7) === 0) for (const q of S.men) { if (!q.alive || q.away) continue; const e = Math.hypot(q.x - o.x, q.z - o.z), far = q.low > 0.5 ? K.see * 0.55 : K.see; if (e < (m ? 45 : far) && space.spots(o.x, o.y + 2, o.z, q.x, eye(q) - 0.2, q.z)) { if (!m || q !== m && e < d - 4) wake(q.i); if (q.i === o.foe) { o.lost = 0; o.sees = true; o.tx = q.x; o.tz = q.z; } } else if (q.i === o.foe) o.sees = false; }
    if (m) o.lost += DT; const fromLair = Math.hypot(o.x - lx, o.z - lz);
    switch (o.st) {
      case 'lurk': if (Math.hypot(o.tx - o.x, o.tz - o.z) < 1 || o.t > 14) { if (o.t > 3 + S.rand() * 5) { const a = S.rand() * 6.28, r = S.rand() * roam, x = lx + Math.cos(a) * r, z = lz + Math.sin(a) * r; if (space.walkable(x, z)) { o.tx = x; o.tz = z; o.t = 0; } } } else { want = K.walk; tx = o.tx; tz = o.tz; } break;
      case 'roar': if (m) look = m; if (o.t > 1.7) go('hunt'); break;
      case 'home': tx = lx; tz = lz; want = K.chase; if (fromLair < 2.5) go('lurk', { foe: -1, tx: o.x, tz: o.z }); break;
      case 'hunt': {
        if (!m || o.lost > 12 || fromLair > K.leash) { go('home', { foe: -1 }); break; } look = d < 6 && o.sees ? m : null; tx = o.tx; tz = o.tz; if (o.lost < 1.5) { tx = m.x; tz = m.z; } want = (d < 1.6 ? 0 : K.chase) * W; const face = faceTo(m);
        if (d < 2.7 && Math.abs(m.y - o.y) < 1.8) { if (face > 0.4 && o.t > 0.35) { go(o.last === 'slam' || S.rand() < 0.45 ? 'sweep' : 'slam'); o.last = o.st; say('demon', { what: 'swing', ...at(1.8) }); } else if (face < -0.2 && o.t > 1.2) { go('back'); say('demon', { what: 'swing', ...at(1.8) }); } }
        else if (o.sees && o.charge < 0 && d > 6 && d < 24 && face > 0.8 && Math.abs(m.y - o.y) < 1.2) { go('ready'); say('demon', { what: 'charge', ...at(2) }); }
        else if (o.sees && o.stone < 0 && d > 5 && d < 40 && face > 0.7) { go('lift'); say('demon', { what: 'lift', ...at(1) }); } break; }
      case 'ready': look = m; turn = 3.2; if (o.t > 0.85 / W) { const a = m ? Math.atan2(-(m.x - o.x), -(m.z - o.z)) : o.yaw; o.yaw = wrap(o.yaw + clamp(wrap(a - o.yaw), -0.2, 0.2)); go('charge', { charge: 9 / W }); } break;
      case 'charge': {
        const v = K.rush * W * clamp(o.t * 5), sx = -Math.sin(o.yaw), sz = -Math.cos(o.yaw), hit = space.ray(o.x, o.y + 1.1, o.z, sx, 0, sz, 0.95); o.sp = v; o.x += sx * v * DT; o.z += sz * v * DT; if (m) o.yaw = wrap(o.yaw + clamp(wrap(Math.atan2(-(m.x - o.x), -(m.z - o.z)) - o.yaw), -0.35 * DT, 0.35 * DT));
        if (!o.done && smash(1.9, 0.2, K.damage.rush, 0)) { o.done = 1; } if (hit) { go('daze'); say('demon', { what: 'crash', ...at(1.4), m: hit.m }); noise(o.x, o.z, 40); } else if (o.t > 1.7 || o.done && o.t > 0.5) { go('rest'); } break; }
      case 'slam': look = o.t < 0.5 ? m : null; turn = 2; if (!o.done && o.t >= K.time.slam) { o.done = 1; say('demon', { what: 'slam', x: o.x - Math.sin(o.yaw) * 1.6, y: o.y, z: o.z - Math.cos(o.yaw) * 1.6 }); noise(o.x, o.z, 30); smash(3.1, 0.35, K.damage.slam, 0); } if (o.t > K.time.slam + 0.95) go('hunt'); break;
      case 'sweep': look = o.t < 0.35 ? m : null; turn = 2.2; want = o.t < 0.5 ? 1.5 : 0; if (m) { tx = m.x; tz = m.z; } if (!o.done && o.t >= K.time.sweep) { o.done = 1; smash(2.9, 0.05, K.damage.sweep, 1); } if (o.t > K.time.sweep + 0.7) go('hunt'); break;
      case 'back': turn = 5.5; if (o.t > 0.25) look = m; if (!o.done && o.t >= 0.6) { o.done = 1; smash(2.7, -0.1, K.damage.back, 0); } if (o.t > 1.2) go('hunt'); break;
      case 'lift': look = m; turn = 2; if (!o.done && o.t >= K.time.lift) { o.done = 1; o.stone = 5 + S.rand() * 3; if (m) { const sx = o.x - Math.sin(o.yaw) * 0.7, sz = o.z - Math.cos(o.yaw) * 0.7, y = o.y + 2.5, v = K.stoneSpeed, T = Math.max(0.35, Math.hypot(m.x - sx, m.z - sz) / v), aimX = m.x + m.vx * T * 0.5, aimZ = m.z + m.vz * T * 0.5; S.stones.push({ id: S.t, x: sx, y, z: sz, vx: (aimX - sx) / T, vy: (eye(m) - 0.5 - y) / T + 0.5 * 9.8 * T, vz: (aimZ - sz) / T }); say('demon', { what: 'throw', ...at(2) }); } } if (o.t > K.time.lift + 0.6) go('hunt'); break;
      case 'daze': if (o.t > K.time.daze) go('hunt'); break; case 'reel': if (o.t > 1.1) go('hunt', { charge: Math.min(o.charge, 1.5) }); break; case 'rest': if (o.t > 0.8) go('hunt'); break;
      case 'burn': { let f = null, b = 1e9; for (const q of S.fires) { const e = Math.hypot(q.x - o.x, q.z - o.z); if (e < b) { b = e; f = q; } } if (f && b < 7) { const e = b || 1; tx = o.x + (o.x - f.x) / e * 4; tz = o.z + (o.z - f.z) / e * 4; want = K.chase * 1.2; } if (o.t > 2.6) go('hunt'); break; }
    }
    if (o.st !== 'charge') {
      let gx = 0, gz = 0; if (want) { if (Math.hypot(tx - o.x, tz - o.z) < 1.3) { gx = tx - o.x; gz = tz - o.z; if (o.st === 'lurk') want = 0; } else if (space.lead(o.x, o.z, tx, tz)) { gx = space.way[0]; gz = space.way[1]; } else want = 0; } if (look) { gx = look.x - o.x; gz = look.z - o.z; }
      let off = 0; if (gx || gz) { off = wrap(Math.atan2(-gx, -gz) - o.yaw); o.yaw = wrap(o.yaw + clamp(off, -turn * W * DT, turn * W * DT)); } o.sp += (want * clamp(1.2 - Math.abs(off)) - o.sp) * (1 - Math.exp(-5 * DT)); o.x -= Math.sin(o.yaw) * o.sp * DT; o.z -= Math.cos(o.yaw) * o.sp * DT;
    }
    space.push(o, DEMON.wide, DEMON.tall); for (const q of S.men) { if (!q.alive || Math.abs(q.y - o.y) > 2) continue; const dx = q.x - o.x, dz = q.z - o.z, e = Math.hypot(dx, dz); if (e < 0.85 && e > 1e-4) { q.x += dx / e * (0.85 - e); q.z += dz / e * (0.85 - e); space.push(q, 0.32, 1.7); } }
    const f = space.floor(o.x, o.z, o.y); o.y += (f - o.y) * (1 - Math.exp(-14 * DT)); o.walked += o.sp * DT; if (o.walked > (o.sp > 5 ? 2.6 : 1.7)) { o.walked = 0; say('demon', { what: 'step', ...at(0), v: o.sp }); } if (--o.breath < 0) { o.breath = 200 + S.rand() * 220 | 0; say('demon', { what: 'breath', ...at(2.1) }); }
    if (o.st === 'hunt' && o.foe < 0) go('home');
  }
  /** The stones in the air. */
  function stones() { S.stones = S.stones.filter(p => { const v = Math.hypot(p.vx, p.vy, p.vz), len = v * DT, w = space.ray(p.x, p.y, p.z, p.vx / v, p.vy / v, p.vz / v, len + 0.2); for (const m of S.men) { if (!m.alive) continue; const y = clamp(p.y, m.y, eye(m)); if (Math.hypot(m.x - p.x, y - p.y, m.z - p.z) < 0.62) { hurt(m, K.damage.stone, p.x - p.vx, p.z - p.vz, { how: 'demon', what: 'stone' }); say('demon', { what: 'burst', x: p.x, y: p.y, z: p.z }); return false; } } if (w) { say('demon', { what: 'burst', x: w.x, y: w.y, z: w.z }); noise(w.x, w.z, 25); return false; } p.x += p.vx * DT; p.y += p.vy * DT; p.z += p.vz * DT; p.vy -= 9.8 * DT; return p.y > -5; }); }
  /** Where the middle of its head is. */
  const headAt = () => [o.x - Math.sin(o.yaw) * DEMON.head[0], o.y + DEMON.head[1], o.z - Math.cos(o.yaw) * DEMON.head[0]];
  return { o, areas: DEMON, step, stones, wound, wake, hear, ignite, afflict, caught, headAt };
}
