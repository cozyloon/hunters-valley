// Riri Yaka, the drinker of blood. Lean, long in the arms and faster than any hunter. Every wound it gives bleeds.
// When it is pressed it falls apart into blood and rises again as several. Only one of them is real: only that one
// leaves red footprints and makes a sound as it runs. Poison sickens it and holds it together. No graphics or sound here.
import { clamp } from './math.js';
const DT = 1 / 60, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };

/** Hit areas from its feet up, bent forward as it runs. The picture keeps to them. */
export const RIRI = { head: [0.5, 1.56, 0.2], chest: [0.2, 0.86, 1.46, 0.3], legs: [0, 0, 0.86, 0.27], arms: [0.24, 0.5, 1.35, 0.13, 0.42], left: [0.24, 0.5, 1.35, 0.13, -0.42], wide: 0.4, tall: 1.7 };
/** Moments when there is nothing of it to hit: it is a pool on the ground. */
export const melted = o => o.st === 'split' && o.t > 0.45 || o.st === 'rise' && o.t < 0.12;

export function makeRiri({ S, space, D, say, hurt, noise, eye }) {
  const K = D.riri, [lx, lz, roam] = S.lair.lair, o = S.demon = { x: lx, y: space.floor(lx, lz, 1), z: lz, yaw: S.rand() * 6.28, st: 'lurk', t: 0, hp: K.health, max: K.health, sp: 0, foe: -1, tx: lx, tz: lz, lost: 0, leap: 3, part: K.split.first, hurtSum: 0, burn: 0, venom: 0, cut: 0, by: -1, vx: 0, vz: 0, breath: 60, walked: 0, done: 0, rage: 0, left: 3, hop: 0, side: 1, sees: false };
  let ids = 0; const go = (st, extra) => { o.st = st; o.t = 0; o.done = 0; if (extra) Object.assign(o, extra); }, live = m => m && m.alive && !m.away, foe = () => (live(S.men[o.foe]) ? S.men[o.foe] : null), at = h => ({ x: o.x, y: o.y + h, z: o.z }), over = () => o.st === 'ash' || o.st === 'fall' || o.st === 'gone', wild = () => (o.venom > 0 ? K.sick : o.rage > 0 ? 1.15 : 1);
  const facing = (q, m) => -(Math.sin(q.yaw) * (m.x - q.x) + Math.cos(q.yaw) * (m.z - q.z)) / (Math.hypot(m.x - q.x, m.z - q.z) || 1);
  function wake(i) { if (over() || o.foe === i && o.st !== 'home') return; if (o.st === 'home' && !(S.men[i] && Math.hypot(S.men[i].x - lx, S.men[i].z - lz) < K.leash - 6)) return; /* on its way back it lets go of whoever stays outside its ground */ const calm = o.st === 'lurk' || o.st === 'home'; o.foe = i; o.lost = 0; if (calm) { go('roar'); say('demon', { what: 'shriek', ...at(1.5) }); noise(o.x, o.z, 45); } }
  function hear(x, z, r, who) { if (who < 0 || o.st !== 'lurk' && o.st !== 'home') return; if (Math.hypot(x - o.x, z - o.z) < Math.min(r * 0.8, 38)) wake(who); }
  /** Damage from a direction. It has no strong side, only a head. */
  function wound(n, zone, by, dx, dz, x, y, z, how) {
    if (over()) return; const slow = how === 'fire' || how === 'venom', d = n * (slow || how === 'trap' ? 1 : zone === 'head' ? K.skull : zone === 'arms' ? K.arms : zone === 'legs' ? K.legs : 1) * (o.rage > 0 ? K.tough : 1); o.hp -= d; const m = S.men[by]; if (m) m.hits++;
    if (!slow) { say('wound', { id: -1, demon: 1, zone, kill: o.hp <= 0, good: true, x, y, z, dx, dz, how, i: by }); o.hurtSum += d; if (by >= 0) { if (!foe()) wake(by); o.lost = 0; } }
    if (o.hp <= 0) { o.hop = 0; go('fall', { hp: 0 }); for (const q of [...S.copies]) pop(q); say('demon', { what: 'perish', ...at(1.2) }); S.task = 'banish'; const who = m || S.men[o.by]; if (who) who.demons++; return; }
    if (o.hp < o.max * o.left / 4) { while (o.left > 0 && o.hp < o.max * o.left / 4) o.left--; o.rage = K.rage; o.part = Math.min(o.part, 0.4); say('demon', { what: 'shriek', ...at(1.5) }); noise(o.x, o.z, 45); }
    if (o.rage <= 0 && o.hurtSum > K.reel && !['reel', 'daze', 'roar', 'split', 'rise', 'leap'].includes(o.st)) { o.hurtSum = 0; go('reel'); say('demon', { what: 'yelp', ...at(1.4) }); }
  }
  function caught() { if (over() || o.st === 'split') return; o.hop = 0; go('daze'); say('demon', { what: 'yelp', ...at(1.4) }); }
  function ignite() { if (over()) return; if (o.burn <= 0) say('demon', { what: 'yelp', ...at(1.4) }); o.burn = Math.max(o.burn, 3); }
  function afflict(harm, lasts, by) { o.by = by; if (harm === 'burn') { ignite(); return; } if (K[harm] > 0) { if (o[harm] <= 0) say('sick', { id: -1, what: harm, ...at(1.3) }); o[harm] = Math.max(o[harm], lasts); } else say('sick', { id: -1, what: 'none', ...at(1.3) }); }
  function claw(q, reach, arc, n, bleed, what, push = 3) { let any = false; for (const m of S.men) { if (!live(m)) continue; const d = Math.hypot(m.x - q.x, m.z - q.z); if (d > reach || Math.abs(m.y - q.y) > 1.7 || facing(q, m) < arc || !space.sees(q.x, q.y + 1.2, q.z, m.x, eye(m) - 0.3, m.z)) continue; any = true; const k = push / (d || 1); m.vx += (m.x - q.x) * k; m.vz += (m.z - q.z) * k; hurt(m, n, q.x, q.z, { how: 'demon', what }); if (bleed && m.alive) m.bleed = Math.max(m.bleed, bleed); } return any; }

  /** One body on its way: turns, runs, and does not walk through walls. */
  function walk(q, want, tx, tz, look, turn) {
    let gx = 0, gz = 0; if (want) { if (Math.hypot(tx - q.x, tz - q.z) < 1.3) { gx = tx - q.x; gz = tz - q.z; } else if (space.lead(q.x, q.z, tx, tz)) { gx = space.way[0]; gz = space.way[1]; } else want = 0; } const back = want < 0; if (look) { gx = look.x - q.x; gz = look.z - q.z; }
    let off = 0; if (gx || gz) { off = wrap(Math.atan2(-gx, -gz) - q.yaw); q.yaw = wrap(q.yaw + clamp(off, -turn * DT, turn * DT)); } q.sp += ((back ? want : want * clamp(1.3 - Math.abs(off), 0.15)) - q.sp) * (1 - Math.exp(-7 * DT)); q.x -= Math.sin(q.yaw) * q.sp * DT; q.z -= Math.cos(q.yaw) * q.sp * DT;
  }
  const settle = q => { space.push(q, RIRI.wide, RIRI.tall); const f = space.floor(q.x, q.z, q.y - (q.hop || 0)); q.y += (f + (q.hop || 0) - q.y) * (1 - Math.exp(-(q.hop ? 40 : 14) * DT)); };

  // --- the false ones ---
  function pop(q, hit) { S.copies = S.copies.filter(p => p !== q); say('demon', { what: 'false', x: q.x, y: q.y + 1, z: q.z, v: hit ? 1 : 0 }); }
  /** Rises again in a ring around the hunter, one real among the false. */
  function scatter() {
    const m = foe() || o, n = K.split.copies + (o.rage > 0 ? 1 : 0), a0 = S.rand() * 6.28, L = []; for (const r of [7.5, 6, 9.5, 4.5]) for (let i = 0; i < 12 && L.length <= n; i++) { const a = a0 + i * 2.4 + r, x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r; if (L.every(p => Math.hypot(p[0] - x, p[1] - z) > 2.6) && space.walkable(x, z) && Math.abs(space.floor(x, z, m.y + 0.5) - m.y) < 1 && space.lead(x, z, m.x, m.z, false, true)) L.push([x, z]); }
    if (!L.length) L.push([o.x, o.z]); const real = S.rand() * L.length | 0; L.forEach(([x, z], i) => { const y = space.floor(x, z, m.y + 0.5), yaw = Math.atan2(-(m.x - x), -(m.z - z)); if (i === real) Object.assign(o, { x, y, z, yaw, sp: 0, hop: 0 }); else S.copies.push({ id: ids++, x, y, z, yaw, st: 'rise', t: 0, sp: 0, foe: o.foe, left: K.split.lasts + S.rand() * 3, wait: 0.5 + S.rand() }); });
  }
  function copy(q) {
    q.t += DT; q.left -= DT; q.wait -= DT; const m = live(S.men[q.foe]) ? S.men[q.foe] : null; if (q.left < 0 || !m) { pop(q); return; } const d = Math.hypot(m.x - q.x, m.z - q.z);
    if (q.st === 'rise') { if (q.t > 0.7) { q.st = 'hunt'; q.t = 0; } } else if (q.st === 'hunt') { walk(q, d < 1.5 ? 0 : K.chase * 0.94, m.x, m.z, d < 3 ? m : null, 6); if (d < 2 && q.wait < 0 && facing(q, m) > 0.5) { q.st = 'claw'; q.t = 0; q.done = 0; } }
    else { walk(q, 0, m.x, m.z, q.t < K.time.claw ? m : null, 4); if (!q.done && q.t > K.time.claw) { q.done = 1; claw(q, 2.1, 0.3, K.damage.copy, 0, 'copy', 1.5); } if (q.t > K.time.claw + 0.7) { q.st = 'hunt'; q.t = 0; q.wait = 1.2 + S.rand(); } }
    settle(q);
  }

  function step() {
    for (const q of [...S.copies]) copy(q); o.t += DT; if (o.st === 'ash') return; if (o.st === 'fall') { if (o.t > 2.4) go('ash'); settle(o); return; }
    o.leap -= DT; o.rage -= DT; if (o.venom <= 0) o.part -= DT; o.hurtSum = Math.max(0, o.hurtSum - 45 * DT); if (o.burn > 0) { o.burn -= DT; wound(K.fire * DT, 'body', -1, 0, 0, o.x, o.y + 1, o.z, 'fire'); } if (o.venom > 0) { o.venom -= DT; wound(K.venom * DT, 'body', -1, 0, 0, o.x, o.y + 1, o.z, 'venom'); } if (over()) return;
    const m = foe(), d = m ? Math.hypot(m.x - o.x, m.z - o.z) : 99, W = wild(), chase = K.chase * W; let want = 0, tx = o.x, tz = o.z, turn = K.turn, look = null;
    if ((S.t & 7) === 0) for (const q of S.men) { if (!live(q)) continue; const e = Math.hypot(q.x - o.x, q.z - o.z), far = q.low > 0.5 ? K.see * 0.55 : K.see; if (e < (m ? 45 : far) && space.spots(o.x, o.y + 1.5, o.z, q.x, eye(q) - 0.2, q.z)) { if (!m || q !== m && e < d - 4) wake(q.i); if (q.i === o.foe) { o.lost = 0; o.sees = true; o.tx = q.x; o.tz = q.z; } } else if (q.i === o.foe) o.sees = false; }
    if (m) o.lost += DT; const level = m && Math.abs(m.y - o.y) < 1.5;
    switch (o.st) {
      case 'lurk': if (Math.hypot(o.tx - o.x, o.tz - o.z) < 1 || o.t > 14) { if (o.t > 2 + S.rand() * 4) { const a = S.rand() * 6.28, r = S.rand() * roam, x = lx + Math.cos(a) * r, z = lz + Math.sin(a) * r; if (space.walkable(x, z)) { o.tx = x; o.tz = z; o.t = 0; } } } else { want = K.walk; tx = o.tx; tz = o.tz; } break;
      case 'roar': look = m; turn = 5; if (o.t > 1.15) go('hunt'); break;
      case 'home': tx = lx; tz = lz; want = K.chase; if (Math.hypot(o.x - lx, o.z - lz) < 2.5) go('lurk', { foe: -1, tx: o.x, tz: o.z }); break;
      case 'hunt': {
        if (!m || o.lost > 12 || Math.hypot(o.x - lx, o.z - lz) > K.leash) { go('home', { foe: -1 }); break; } tx = o.tx; tz = o.tz; if (o.lost < 1.5) { tx = m.x; tz = m.z; } want = d < 1.3 ? 0 : chase; look = d < 4 && o.sees ? m : null; const face = facing(o, m);
        if (o.part < 0 && o.sees && d < 26 && level) { go('split'); say('demon', { what: 'split', ...at(0.8) }); } else if (d < 2.2 && level && face > 0.4 && o.t > 0.15) { go('claw'); say('demon', { what: 'hiss', ...at(1.4) }); }
        else if (o.sees && o.leap < 0 && d > 4.5 && d < 12 && face > 0.85 && level) { go('ready'); say('demon', { what: 'crouch', ...at(1.2) }); } break; }
      case 'claw': look = m; turn = 4.5; want = d > 1.4 ? 2.4 : 0; if (m) { tx = m.x; tz = m.z; } if (o.done < 1 && o.t >= K.time.claw) { o.done = 1; claw(o, 2.35, 0.25, K.damage.claw, 1, 'claw'); say('demon', { what: 'rip', ...at(1.2) }); } if (o.done < 2 && o.t >= K.time.claw + 0.36) { o.done = 2; claw(o, 2.35, 0.25, K.damage.claw * 0.7, 1, 'claw'); say('demon', { what: 'rip', ...at(1.2) }); } if (o.t > K.time.claw + 0.8) go(S.rand() < K.shy ? 'flee' : 'hunt', { side: S.rand() < 0.5 ? -1 : 1 }); break;
      case 'flee': { if (!m || o.t > 1.15) { go('hunt'); break; } const e = d || 1, ux = (o.x - m.x) / e, uz = (o.z - m.z) / e; tx = o.x + (ux * 0.7 - uz * o.side) * 5; tz = o.z + (uz * 0.7 + ux * o.side) * 5; if (space.walkable(tx, tz)) want = chase * 1.1; else o.side *= -1; turn = 9; break; }
      case 'ready': look = m; turn = 5; if (o.t > 0.6 / W) { if (!m) { go('hunt'); break; } const T = clamp(d / K.jump, 0.35, 0.85), a = Math.atan2(-(m.x + m.vx * T * 0.45 - o.x), -(m.z + m.vz * T * 0.45 - o.z)); o.yaw = wrap(o.yaw + clamp(wrap(a - o.yaw), -0.35, 0.35)); go('leap', { air: T, leap: 5 + S.rand() * 2.5 }); say('demon', { what: 'spring', ...at(1.2) }); } break;
      case 'leap': { o.x -= Math.sin(o.yaw) * K.jump * DT; o.z -= Math.cos(o.yaw) * K.jump * DT; o.sp = K.jump; const head = space.roof(o.x, o.z, o.y + 1) - (o.y - o.hop) - RIRI.tall; o.hop = Math.max(0.01, Math.min(Math.sin(clamp(o.t / o.air) * Math.PI) * 1.25, head)); if (!o.done && claw(o, 1.75, 0, K.damage.leap, 2, 'leap', 6)) o.done = 1; if (o.t >= o.air) { o.hop = 0; o.sp = 0; say('demon', { what: 'landed', ...at(0) }); go('rest'); } break; }
      case 'rest': if (o.t > 0.95 / W) go('hunt'); break; case 'reel': if (o.t > 0.8) go('hunt', { part: Math.min(o.part, 3) }); break; case 'daze': if (o.t > K.caught) go('hunt'); break;
      case 'split': if (o.t > 0.85) { scatter(); go('rise', { part: K.split.again }); say('demon', { what: 'risen', ...at(0.6) }); } break;
      case 'rise': look = m; if (o.t > 0.7) go('hunt'); break;
    }
    if (o.st !== 'leap') walk(o, want, tx, tz, look, turn * W);
    settle(o); if (o.st !== 'leap' && !melted(o)) for (const q of S.men) { if (!q.alive || Math.abs(q.y - o.y) > 2) continue; const dx = q.x - o.x, dz = q.z - o.z, e = Math.hypot(dx, dz); if (e < 0.7 && e > 1e-4) { q.x += dx / e * (0.7 - e); q.z += dz / e * (0.7 - e); space.push(q, 0.32, 1.7); } }
    o.walked += Math.abs(o.sp) * DT; if (o.walked > (o.sp > 3 ? 1.5 : 0.95) && o.st !== 'leap') { o.walked = 0; o.foot = o.foot === 1 ? -1 : 1; const s = Math.sin(o.yaw), c = Math.cos(o.yaw); say('demon', { what: 'print', x: o.x + c * 0.14 * o.foot, y: o.y, z: o.z - s * 0.14 * o.foot, yaw: o.yaw, v: o.sp }); } if (--o.breath < 0) { o.breath = 170 + S.rand() * 200 | 0; if (!melted(o)) say('demon', { what: 'sniff', ...at(1.5) }); }
  }
  const headAt = () => [o.x - Math.sin(o.yaw) * RIRI.head[0], o.y + RIRI.head[1], o.z - Math.cos(o.yaw) * RIRI.head[0]];
  return { o, areas: RIRI, step, stones() {}, wound, wake, hear, ignite, afflict, caught, headAt, pop, melted: () => melted(o) };
}
