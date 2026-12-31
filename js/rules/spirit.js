// What Mohini and Kalu Kumaraya have in common: they wait in their lair, hear and see, come for a hunter, are wounded, fall and turn to ash.
// What each of them does besides comes from its own file. No graphics or sound here.
import { clamp } from './math.js';
export const DT = 1 / 60, wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };

/** K: its values. SHAPE: hit areas. own(q): gives { hunt, does: { state: g => … }, hit, lit, idle, wrath, hidden, steps } for this one. */
export function makeSpirit({ S, space, D, say, hurt, noise, eye }, K, SHAPE, own) {
  const [lx, lz, roam] = S.lair.lair, o = S.demon = { x: lx, y: space.floor(lx, lz, 1), z: lz, yaw: S.rand() * 6.28, st: 'lurk', t: 0, hp: K.health, max: K.health, sp: 0, foe: -1, tx: lx, tz: lz, lost: 0, hurtSum: 0, burn: 0, venom: 0, cut: 0, by: -1, vx: 0, vz: 0, breath: 60, walked: 0, done: 0, rage: 0, left: 3, foot: 1, sees: false };
  const go = (st, extra) => { o.st = st; o.t = 0; o.done = 0; if (extra) Object.assign(o, extra); }, live = m => m && m.alive && !m.away, foe = () => (live(S.men[o.foe]) ? S.men[o.foe] : null), at = h => ({ x: o.x, y: o.y + h, z: o.z }), over = () => o.st === 'ash' || o.st === 'fall' || o.st === 'gone', cry = (what, h = 1.5, more) => say('demon', { what, ...at(h), ...more });
  const facing = m => -(Math.sin(o.yaw) * (m.x - o.x) + Math.cos(o.yaw) * (m.z - o.z)) / (Math.hypot(m.x - o.x, m.z - o.z) || 1), hidden = () => !!X.hidden && X.hidden();
  function wake(i) { if (over() || o.foe === i && o.st !== 'home') return; if (o.st === 'home' && !(S.men[i] && Math.hypot(S.men[i].x - lx, S.men[i].z - lz) < K.leash - 6)) return; /* on its way back it lets go of whoever stays outside its ground */ const calm = o.st === 'lurk' || o.st === 'home'; o.foe = i; o.lost = 0; if (calm) { go('roar'); X.wrath(true); noise(o.x, o.z, 45); } }
  function hear(x, z, r, who) { if (who < 0 || o.st !== 'lurk' && o.st !== 'home') return; if (Math.hypot(x - o.x, z - o.z) < Math.min(r * 0.8, 38)) wake(who); }
  function wound(n, zone, by, dx, dz, x, y, z, how) {
    if (over()) return; const slow = how === 'fire' || how === 'venom' || how === 'cut', d = n * (slow || how === 'trap' ? 1 : zone === 'head' ? K.skull : zone === 'arms' ? K.arms : zone === 'legs' ? K.legs : 1) * (o.rage > 0 ? K.tough : 1); o.hp -= d; const m = S.men[by]; if (m) m.hits++;
    if (!slow) { say('wound', { id: -1, demon: 1, zone, kill: o.hp <= 0, good: true, x, y, z, dx, dz, how, i: by }); o.hurtSum += d; if (by >= 0) { if (!foe()) wake(by); o.lost = 0; } }
    if (o.hp <= 0) { go('fall', { hp: 0 }); cry('perish', 1.2); S.task = 'banish'; const who = m || S.men[o.by]; if (who) who.demons++; return; }
    if (o.hp < o.max * o.left / 4) { while (o.left > 0 && o.hp < o.max * o.left / 4) o.left--; o.rage = K.rage; X.wrath(false); noise(o.x, o.z, 45); }
    if (!slow && X.hit && X.hit(how)) return; if (!hidden() && o.rage <= 0 && o.hurtSum > K.reel && !['reel', 'daze', 'roar'].includes(o.st)) { o.hurtSum = 0; go('reel'); cry('pain', 1.4); }
  }
  function caught() { if (over() || hidden()) return; go('daze'); cry('pain', 1.4); }
  function ignite() { if (over() || hidden()) return; if (o.burn <= 0) { cry('pain', 1.4); X.lit?.(); } o.burn = Math.max(o.burn, 3); }
  function afflict(harm, lasts, by) { o.by = by; if (harm === 'burn') { ignite(); return; } if (K[harm] > 0) { if (o[harm] <= 0) say('sick', { id: -1, what: harm, ...at(1.3) }); o[harm] = Math.max(o[harm], lasts); } else say('sick', { id: -1, what: 'none', ...at(1.3) }); }
  /** A stroke at everybody in front of it. harm: what is left behind, bleeding or poison. */
  function strike(reach, arc, n, harm, what, push = 3) { let any = false; for (const m of S.men) { if (!live(m)) continue; const d = Math.hypot(m.x - o.x, m.z - o.z); if (d > reach || Math.abs(m.y - o.y) > 1.7 || facing(m) < arc || !space.sees(o.x, o.y + 1.3, o.z, m.x, eye(m) - 0.3, m.z)) continue; any = true; const k = push / (d || 1); m.vx += (m.x - o.x) * k; m.vz += (m.z - o.z) * k; hurt(m, n, o.x, o.z, { how: 'demon', what }); if (m.alive) { if (harm.bleed) m.bleed = Math.max(m.bleed, harm.bleed); if (harm.venom) m.venom = Math.max(m.venom, harm.venom); } } return any; }
  function walk(want, tx, tz, look, turn) {
    let gx = 0, gz = 0; if (want) { if (Math.hypot(tx - o.x, tz - o.z) < 1.3) { gx = tx - o.x; gz = tz - o.z; } else if (space.lead(o.x, o.z, tx, tz)) { gx = space.way[0]; gz = space.way[1]; } else want = 0; } if (look) { gx = look.x - o.x; gz = look.z - o.z; }
    let off = 0; if (gx || gz) { off = wrap(Math.atan2(-gx, -gz) - o.yaw); o.yaw = wrap(o.yaw + clamp(off, -turn * DT, turn * DT)); } o.sp += (want * clamp(1.3 - Math.abs(off), 0.15) - o.sp) * (1 - Math.exp(-7 * DT)); o.x -= Math.sin(o.yaw) * o.sp * DT; o.z -= Math.cos(o.yaw) * o.sp * DT;
  }
  const settle = () => { space.push(o, SHAPE.wide, SHAPE.tall); o.y += (space.floor(o.x, o.z, o.y) - o.y) * (1 - Math.exp(-14 * DT)); };
  const does = {
    lurk(g) { if (Math.hypot(o.tx - o.x, o.tz - o.z) < 1 || o.t > 14) { if (o.t > 2 + S.rand() * 4) { const a = S.rand() * 6.28, r = S.rand() * roam, x = lx + Math.cos(a) * r, z = lz + Math.sin(a) * r; if (space.walkable(x, z)) { o.tx = x; o.tz = z; o.t = 0; } } } else { g.want = K.walk; g.tx = o.tx; g.tz = o.tz; } },
    roar(g) { g.look = g.m; g.turn = 5; if (o.t > 1.2) go('hunt'); },
    home(g) { g.tx = lx; g.tz = lz; g.want = K.chase; if (Math.hypot(o.x - lx, o.z - lz) < 2.5) go('lurk', { foe: -1, tx: o.x, tz: o.z }); },
    hunt(g) { if (!g.m || o.lost > 12 || Math.hypot(o.x - lx, o.z - lz) > K.leash) { go('home', { foe: -1 }); return; } g.tx = o.tx; g.tz = o.tz; if (o.lost < 1.5) { g.tx = g.m.x; g.tz = g.m.z; } g.want = g.d < 1.3 ? 0 : K.chase * g.W; g.look = g.d < 4 && o.sees ? g.m : null; X.hunt(g); },
    rest(g) { g.look = g.m; g.turn = 2; if (o.t > (o.pause || 0.7)) go('hunt'); },
    reel() { if (o.t > 0.85) go('hunt'); }, daze() { if (o.t > K.caught) go('hunt'); },
  };
  function step() {
    o.t += DT; if (o.st === 'ash' || o.st === 'gone') return; if (o.st === 'fall') { if (o.t > 2.4) go('ash'); settle(); return; }
    o.rage -= DT; o.hurtSum = Math.max(0, o.hurtSum - 45 * DT); for (const [h, n] of [['burn', 'fire'], ['venom', 'venom'], ['cut', 'cut']]) if (o[h] > 0) { o[h] -= DT; wound(K[n] * DT, 'body', -1, 0, 0, o.x, o.y + 1, o.z, n); if (over()) return; } X.tick?.();
    const m = foe(), d = m ? Math.hypot(m.x - o.x, m.z - o.z) : 99, W = (o.venom > 0 ? K.sick : o.rage > 0 ? 1.15 : 1) * (X.pace ? X.pace() : 1), g = { m, d, W, want: 0, tx: o.tx, tz: o.tz, turn: K.turn, look: null, fixed: false, level: m && Math.abs(m.y - o.y) < 1.5, face: m ? facing(m) : 0 };
    if ((S.t & 7) === 0) for (const q of S.men) { if (!live(q)) continue; const e = Math.hypot(q.x - o.x, q.z - o.z), far = q.low > 0.5 ? K.see * 0.55 : K.see; if (e < (m ? 45 : far) && space.spots(o.x, o.y + 1.5, o.z, q.x, eye(q) - 0.2, q.z)) { if (!m || q !== m && e < d - 4) wake(q.i); if (q.i === o.foe) { o.lost = 0; o.sees = true; o.tx = q.x; o.tz = q.z; } } else if (q.i === o.foe) o.sees = false; }
    if (m) o.lost += DT; (X.does[o.st] || does[o.st])(g); if (!g.fixed) { walk(g.want, g.tx, g.tz, g.look, g.turn * Math.min(1, W)); settle(); }
    if (!hidden() && !g.fixed) for (const q of S.men) { if (!q.alive || Math.abs(q.y - o.y) > 2) continue; const dx = q.x - o.x, dz = q.z - o.z, e = Math.hypot(dx, dz); if (e < 0.7 && e > 1e-4) { q.x += dx / e * (0.7 - e); q.z += dz / e * (0.7 - e); space.push(q, 0.32, 1.7); } }
    if (!g.fixed) o.walked += Math.abs(o.sp) * DT; if (o.walked > (o.sp > 3 ? 1.5 : 0.85)) { o.walked = 0; o.foot = -o.foot; if (X.steps) cry('tread', 0, { v: o.sp }); } if (--o.breath < 0) { o.breath = X.idle(); }
  }
  const X = own({ o, S, K, go, cry, strike, foe, live, facing, at, over, settle }), headAt = () => [o.x - Math.sin(o.yaw) * SHAPE.head[0], o.y + SHAPE.head[1], o.z - Math.cos(o.yaw) * SHAPE.head[0]];
  return { o, areas: SHAPE, step, stones() {}, wound, wake, hear, ignite, afflict, caught, headAt, pop() {}, melted: hidden };
}
