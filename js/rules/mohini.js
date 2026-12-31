// Mohini, the woman in white. She calls with voices that are not hers, breathes poison, and goes out of sight to come from behind.
// Unseen she still weeps, and the weeping is always where she is: the other voices lie. Fire hurts her most and keeps her in sight.
import { DT, makeSpirit } from './spirit.js';
/** Hit areas from her feet up. The picture keeps to them. */
export const MOHINI = { head: [0.1, 1.67, 0.17], chest: [0.05, 0.92, 1.5, 0.25], legs: [0, 0, 0.92, 0.25], arms: [0.1, 0.72, 1.4, 0.11, 0.33], left: [0.1, 0.72, 1.4, 0.11, -0.33], wide: 0.36, tall: 1.8 };
export function makeMohini(q) {
  const { S, space, D } = q, K = D.mohini, T = K.time;
  return makeSpirit(q, K, MOHINI, ({ o, go, cry, strike, live }) => {
    Object.assign(o, { fade: K.veil.first, puff: 4, lure: 0, weep: 0 }); const unseen = () => o.st === 'veil', show = () => { go('grasp', { fade: K.veil.again * (o.rage > 0 ? 0.6 : 1) }); cry('shown'); };
    /** Somebody calls from a place where nobody is. */
    const lure = m => { const a = Math.atan2(o.x - m.x, o.z - m.z) + 1.3 + S.rand() * 3.7, r = 8 + S.rand() * 9; cry('lure', 1.5, { x: m.x + Math.sin(a) * r, y: m.y + 1.5, z: m.z + Math.cos(a) * r, v: S.rand() * 4 | 0 }); };
    return {
      wrath(first) { cry('wail'); if (!first) o.fade = Math.min(o.fade, 0.6); }, idle: () => { if (o.st === 'lurk') cry('weep'); else if (o.st === 'hunt') cry('sigh'); return 190 + S.rand() * 190 | 0; },
      tick() { if (o.burn <= 0) o.fade -= DT; o.puff -= DT; },
      hit() { if (o.st !== 'veil' && o.st !== 'fade') return false; o.hurtSum = 0; go('reel', { fade: K.veil.again }); cry('found'); return true; },
      lit() { if (o.st === 'veil' || o.st === 'fade') { go('reel'); o.fade = K.veil.again; } },
      hunt(g) {
        if (o.fade < 0 && o.sees && g.d < 28) { go('fade'); cry('fade'); } else if (g.d < 2.8 && g.level && g.face > 0.4 && o.t > 0.1) { go('claw'); cry('draw'); }
        else if (o.puff < 0 && o.sees && g.level && g.d > 2.6 && g.d < K.breath.reach - 1 && g.face > 0.9) { go('breathe', { puff: K.breath.every + S.rand() * 3 }); cry('inhale'); }
      },
      does: {
        claw(g) { g.look = g.m; g.turn = 5; if (g.m && g.d > 1.2 && o.t < T.claw) { g.want = 5.6 * g.W; /* she comes with the stroke: walking away is not enough */ g.tx = g.m.x; g.tz = g.m.z; } if (o.done < 1 && o.t >= T.claw) { o.done = 1; strike(2.25, 0.3, K.damage.claw, { venom: K.sicken.claw }, 'nails'); cry('rip', 1.2); } if (o.t > T.claw + 0.65) go('hunt'); },
        // she draws breath, then it comes out of her in front, and hangs there
        breathe(g) { g.look = g.m; g.turn = o.t < T.breath ? 3 : 0.9; if (o.t >= T.breath) { if (!o.done) cry('breath', 1.5, { yaw: o.yaw, v: K.breath.reach }); const n = 1 + Math.floor((o.t - T.breath) / 0.3); if (n > o.done) { o.done = n; const r = Math.min(K.breath.reach, 2.5 + n * 1.6); strike(r, K.breath.arc, K.damage.breath, { venom: K.sicken.breath }, 'breath', 0); } } if (o.t > T.breath + K.breath.lasts) go('rest', { pause: 0.8 }); },
        fade(g) { g.look = g.m; if (o.t > 0.7) go('veil', { lure: 0.5, weep: 1.1 }); },
        veil(g) {
          const m = g.m; if (!m) { go('home', { foe: -1 }); return; } o.lost = 0; o.lure -= DT; o.weep -= DT; if (o.lure < 0) { o.lure = 1.2 + S.rand() * 0.9; lure(m); } if (o.weep < 0) { o.weep = 1.5; cry('weep', 1.5, { v: 1 }); }
          const far = o.t < K.veil.least ? 5.5 : 1.7, back = [m.x + Math.sin(m.yaw) * far, m.z + Math.cos(m.yaw) * far], ok = space.walkable(...back); g.tx = ok ? back[0] : m.x; g.tz = ok ? back[1] : m.z; const e = Math.hypot(g.tx - o.x, g.tz - o.z); g.want = e < 0.5 || !ok && g.d < 5 && o.t < K.veil.least ? 0 : K.chase * 1.1 * g.W; if (e < 0.8) g.look = m; g.turn = 7;
          if (o.t > K.veil.least && g.level && g.d < K.veil.near || o.t > K.veil.lasts || o.t > 1 && Math.hypot(o.x - S.lair.lair[0], o.z - S.lair.lair[1]) > K.leash) show();
        },
        grasp(g) { g.look = g.m; g.turn = o.t < T.grasp ? 4.5 : 1; if (g.m && g.d > 1.2 && o.t < T.grasp) { g.want = 6.2; g.tx = g.m.x; g.tz = g.m.z; } if (!o.done && o.t >= T.grasp) { o.done = 1; strike(2.4, 0.35, K.damage.grasp, { venom: K.sicken.grasp }, 'grasp', 2); cry('rip', 1.2); } if (o.t > T.grasp + 0.6) go('rest', { pause: 0.7 }); },
      }, unseen, live,
    };
  });
}
