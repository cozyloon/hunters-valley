// The throwing knives: how they look, how they fly, and where they lie until somebody picks them up.
import { THREE, mat, Mesh3, U } from './gfx.js';
import { Smith, curve, metalM, STEEL, LOW } from './smith.js';
let G = null, M = null;
/** A small leaf-shaped knife that points along -z. */
export function bladeModel() {
  if (!G) { const m = new Smith(), n = LOW ? 3 : 7; m.paint(...STEEL); // one piece of steel: a leaf in front, a tang bound with cord, and a ring behind
    const B = curve([[0.022, 0.0055], [0.012, 0.0068], [-0.004, 0.0135], [-0.045, 0.0185], [-0.09, 0.0178], [-0.135, 0.0112], [-0.177, 0.0004]], n); for (const s of [1, -1]) for (const u of [1, -1]) { const R = B.map(([z, w], i) => { const t = 0.0034 * Math.min(1, w / 0.006), q = w * (1 - 0.05 * Math.max(0, Math.sin(i * 5.3) * Math.sin(i * 2.1) - 0.4)); return [[0, u * t, z], [s * w * 0.12, u * t * 0.93, z], [s * w * 0.74, u * t * 0.42, z], [s * w * 0.8, u * t * 0.36, z], [s * q, 0, z]]; }), c0 = m.c.length; m.skin(R, false, (i, j) => [0.55, 0.1, 0.1, 0.7, 1.2][j], null, [0, u, 0]); for (let k = 0; c0 + k * 3 < m.c.length; k++) if (k % 5 > 2) m.c[c0 + k * 3] = m.c[c0 + k * 3 + 1] = m.c[c0 + k * 3 + 2] = 0.36; }
    m.paint(...STEEL).loft([[0.104, 0, 0.0085, 0.0034, 3], [0.06, 0, 0.0078, 0.0034, 3], [0.018, 0, 0.0068, 0.0034, 3]], { steps: 3 }).tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832; return [Math.sin(a) * 0.0085, 0, 0.1115 - Math.cos(a) * 0.0085, 0.0026]; }), LOW ? 5 : 8); m.soft(0.125, 0.022, 0.015).wind(0.098, 0.026, () => [0, 0, 0.0092, 0.0054], LOW ? 14 : 24, 0.0017).soft(0.34, 0.27, 0.16).wind(0.101, 0.097, () => [0, 0, 0.0094, 0.0056], 2, 0.0018).wind(0.028, 0.023, () => [0, 0, 0.0086, 0.0054], 2, 0.0018);
    G = m.build(); M = metalM({ key: '-blade', fGlow: 'totalEmissiveRadiance += vec3(.35,.62,1.)*uSight*(.35 + .65*step(.5, fract(uTime*1.7)))*.9;' }); }
  const o = new THREE.Mesh(G, M); o.castShadow = true; return o;
}
let A = null; /** An arrow that points along -z, with its tip at the middle. */
function arrow() { if (!A) { const m = new Mesh3(); m.paint(0.34, 0.24, 0.12).tube([[0, 0, 0.7, 0.0055], [0, 0, 0.03, 0.005]], 5, { cap: true }).paint(0.3, 0.3, 0.32).tube([[0, 0, 0.05, 0.012], [0, 0, 0, 0.001]], 4).paint(0.42, 0.36, 0.28); for (let i = 0; i < 3; i++) { const a = i * 2.094, c = Math.cos(a) * 0.026, s = Math.sin(a) * 0.026; for (const q of [1, -1]) { const P = [[0, 0, 0.68], [c, s, 0.67], [c, s, 0.6], [0, 0, 0.56]]; m.sheet(...(q > 0 ? P : P.reverse())); } } A = m.build(); } const o = new THREE.Mesh(A, mat({ vertexColors: true, roughness: 0.8 }, { key: 'arrow' })); o.castShadow = true; return o; }
export function makeBlades(scene, space) {
  const lying = new Map(); let air = [], stuck = []; bladeModel();
  return { reset() { for (const o of lying.values()) scene.remove(o); for (const f of air) scene.remove(f.o); for (const o of stuck) scene.remove(o); lying.clear(); air = []; stuck = []; },
    /** e: the event of the throw. */ fly(e) { const o = e.arrow ? arrow() : bladeModel(); scene.add(o); air.push({ o, arrow: e.arrow, x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz, t: 0 }); },
    /** Something was hit: the knife that is nearest to it stops there. */ stop(e) { let b = null, d = 3; for (const f of air) { const q = Math.hypot(f.x - e.x, f.y - e.y, f.z - e.z); if (q < d) { d = q; b = f; } } if (b) b.t = 9; },
    update(S, dt) {
      air = air.filter(f => { f.t += dt; const v = Math.hypot(f.vx, f.vy, f.vz) || 1, w = f.t > 3 || space.ray(f.x, f.y, f.z, f.vx / v, f.vy / v, f.vz / v, v * dt + 0.02); if (w) { if (f.arrow && w.t !== undefined && f.t < 3) { f.o.position.set(f.x + f.vx / v * w.t, f.y + f.vy / v * w.t, f.z + f.vz / v * w.t); stuck.push(f.o); if (stuck.length > 14) scene.remove(stuck.shift()); } else scene.remove(f.o); return false; } f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vy -= 9.8 * dt; f.o.position.set(f.x, f.y, f.z); f.o.rotation.set(f.arrow ? Math.atan2(f.vy, Math.hypot(f.vx, f.vz)) : f.t * -26, Math.atan2(-f.vx, -f.vz), 0, 'YXZ'); return true; });
      const now = new Set(); for (const f of S.finds) if (f.k === 'blade') { now.add(f.id); if (lying.has(f.id)) continue; const o = bladeModel(); o.position.set(f.x, f.y, f.z); o.rotation.set(-0.5, f.id * 2.4, 0.25, 'YXZ'); o.scale.setScalar(1.25); scene.add(o); lying.set(f.id, o); } for (const [id, o] of lying) if (!now.has(id)) { scene.remove(o); lying.delete(id); }
    } };
}
