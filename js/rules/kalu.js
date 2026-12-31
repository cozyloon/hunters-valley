// Kalu Kumaraya, the Black Prince. He sinks into the ground as a shadow and rises behind the hunter with his blade.
// Light holds him: beside a burning lamp or a fire he is slow and cannot go under, so he puts the lamps out, and that takes him a moment. A shadow that runs into light is thrown out of the ground. Bleeding hurts him most.
import { DT, makeSpirit } from './spirit.js';
/** Hit areas from his feet up. The picture keeps to them. */
export const KALU = { head: [0.1, 1.86, 0.18], chest: [0.06, 1.0, 1.66, 0.29], legs: [0, 0, 1.0, 0.27], arms: [0.12, 0.8, 1.55, 0.13, 0.42], left: [0.12, 0.8, 1.55, 0.13, -0.42], wide: 0.42, tall: 2.0 };
export function makeKalu(q) {
  const { S, space, D, yard, own = () => true } = q, K = D.kalu, T = K.time, [lx, lz] = S.lair.lair, lamps = (yard && yard.lamps || []).map((l, i) => ({ i, x: l.x, y: l.y, z: l.z, no: l.candles })).filter(l => !l.no && Math.hypot(l.x - lx, l.z - lz) < K.leash + 14);
  const lamp = (x, y, z, r = K.light) => { let b = null, e = r; for (const l of lamps) { if (S.out.has(l.i) || !own(l.i) /* the lamp of a kennel is the hounds' own */ || Math.abs(l.y - y - 1.5) > 3) continue; const d = Math.hypot(l.x - x, l.z - z); if (d < e) { e = d; b = l; } } return b; }, fire = (x, y, z) => S.fires.some(f => Math.hypot(f.x - x, f.z - z) < K.blaze && Math.abs(f.y - y) < 3);
  return makeSpirit(q, K, KALU, ({ o, go, cry, strike }) => {
    Object.assign(o, { dive: K.dive.first, bright: 0, x0: 0, z0: 0, x1: 0, z1: 0, over: 1 }); const under = () => o.st === 'under' || o.st === 'sink' && o.t > 0.4 || o.st === 'rise' && o.t < 0.15;
    const snuff = l => { if (S.out.has(l.i)) return; S.out.add(l.i); cry('snuff', 0, { x: l.x, y: l.y, z: l.z }); }, dark = (x, y, z) => !lamp(x, y, z) && !fire(x, y, z);
    /** A dark place near the hunter, behind them if there is one. */
    function place(m) { const back = Math.atan2(Math.sin(m.yaw), Math.cos(m.yaw)); for (const r of [2.6, 3.6, 5]) for (const t of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) { const x = m.x + Math.sin(back + t) * r, z = m.z + Math.cos(back + t) * r, y = space.floor(x, z, m.y + 0.5); if (space.walkable(x, z) && Math.abs(y - m.y) < 1 && dark(x, y, z) && space.sees(x, y + 1.4, z, m.x, m.y + 1.2, m.z)) return [x, z]; } return null; }
    return {
      steps: true, hidden: under, pace: () => (o.bright ? K.slow : 1), idle: () => { if (!under()) cry(o.st === 'lurk' ? 'hum' : 'breathing'); return 220 + S.rand() * 220 | 0; },
      wrath(first) { cry('laugh'); if (!first) { o.dive = Math.min(o.dive, 0.5); for (let i = 0; i < 3; i++) { const l = lamp(o.x, o.y, o.z, K.gust); if (l) snuff(l); } } },
      tick() { o.dive -= DT; if (S.t % 6 === 0) { const b = o.burn > 0 || fire(o.x, o.y, o.z) ? 2 : lamp(o.x, o.y, o.z) ? 1 : 0; if (b && !o.bright && !under() && o.foe >= 0) cry('burnt'); o.bright = b; } },
      hunt(g) {
        const l = o.bright === 1 && (g.d > 2.6 || o.t > 0.6) ? lamp(o.x, o.y, o.z, K.light + 0.5) : null; if (l) { go('snuffing', { aim: l.i }); cry('reach'); return; }
        if (o.dive < 0 && !o.bright && g.d < 26 && o.lost < 3) { const p = place(g.m); o.dive = 1; if (p) { go('sink', { x0: o.x, z0: o.z, x1: p[0], z1: p[1] }); cry('sink', 0.2); return; } }
        if (g.d < 3 && g.level && g.face > 0.4 && o.t > 0.1) { go('claw'); cry('draw'); return; } if (!o.bright && o.sees && g.level && g.d >= 3 && g.d < 5 && g.face > 0.92 && o.t > 0.2) { go('thrust'); cry('draw'); }
      },
      does: {
        snuffing(g) { const l = lamps.find(q => q.i === o.aim); if (l) g.look = l; g.turn = 6; if (!o.done && o.t > T.snuff) { o.done = 1; if (l) snuff(l); } if (o.t > T.snuff + 0.45) go('hunt'); },
        claw(g) { g.look = g.m; g.turn = 4.4; if (g.m && g.d > 1.5 && o.t < T.cut + 0.5) { g.want = 5.4 * g.W; /* he walks into both cuts */ g.tx = g.m.x; g.tz = g.m.z; } if (o.done < 1 && o.t >= T.cut) { o.done = 1; strike(2.75, 0.2, K.damage.cut, { bleed: 1 }, 'blade'); cry('rip', 1.3); } if (o.done < 2 && o.t >= T.cut + 0.5) { o.done = 2; strike(2.75, 0.2, K.damage.cut * 0.75, { bleed: 1 }, 'blade'); cry('rip', 1.3); } if (o.t > T.cut + 1.05) go('rest', { pause: 0.55 }); },
        thrust(g) { g.look = o.t < T.thrust * 0.92 ? g.m : null; g.turn = 5; if (o.t > T.thrust * 0.5 && o.t < T.thrust + 0.1) { g.want = 9; g.tx = o.x - Math.sin(o.yaw) * 3; g.tz = o.z - Math.cos(o.yaw) * 3; } if (!o.done && o.t >= T.thrust) { o.done = 1; cry('rip', 1.3); } if (o.done === 1 && o.t < T.thrust + 0.16 && strike(3.1, 0.62, K.damage.thrust, { bleed: 2 }, 'thrust', 5)) o.done = 2; /* the point runs through all of this time */ if (o.t > T.thrust + 0.55) go('rest', { pause: 0.55 }); },
        sink(g) { g.look = g.m; if (o.t > 0.5) { const l = Math.hypot(o.x1 - o.x0, o.z1 - o.z0); go('under', { x0: o.x, z0: o.z, over: Math.max(0.35, l / K.dive.speed) }); } },
        /** As a shadow on the ground, straight there, through walls and all. */
        under(g) { g.fixed = true; const k = Math.min(1, o.t / o.over); o.x = o.x0 + (o.x1 - o.x0) * k; o.z = o.z0 + (o.z1 - o.z0) * k; o.y += (space.floor(o.x, o.z, o.y + 0.6) - o.y) * 0.3; o.sp = 0; const again = K.dive.again * (o.rage > 0 ? 0.6 : 1); if (o.t > 0.12 && !dark(o.x, o.y, o.z) && space.walkable(o.x, o.z)) { go('daze', { dive: again }); o.y = space.floor(o.x, o.z, o.y + 0.6); cry('thrown'); return; } if (k >= 1) { const m = g.m; if (m) o.yaw = Math.atan2(-(m.x - o.x), -(m.z - o.z)); go('rise', { dive: again }); cry('risen', 0.4); } },
        rise(g) { g.look = g.m; g.turn = 5; if (o.t > 0.55) { if (g.m && g.level && g.d < 4.2 && g.face > 0.7) { go('thrust'); cry('draw'); } else go('hunt'); } },
      },
    };
  });
}
