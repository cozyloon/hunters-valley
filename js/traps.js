// The two traps, as they lie on the ground: iron jaws, and a pot of nails with its string.
import { THREE, mat, Mesh3 } from './gfx.js';
let M = null, G = null;
function build() {
  M = mat({ vertexColors: true, metalness: 0.35, roughness: 0.6 }, { key: 'trap' });
  const jaw = (up, m = new Mesh3()) => { for (const s of [-1, 1]) { const at = t => { const a = t * Math.PI, r = 0.21; return [Math.cos(a) * r, 0.025 + Math.sin(a) * r * Math.sin(up), s * Math.sin(a) * r * Math.cos(up)]; }, P = Array.from({ length: 9 }, (_, i) => [...at(i / 8), 0.011]); m.paint(0.16, 0.12, 0.1).tube(P, 6); for (let i = 1; i < 8; i++) { const [x, y, z] = at(i / 8), k = 1 - 0.0, n = up > 1 ? [0, 0, -s * 0.045] : [0, 0.05, 0]; m.paint(0.3, 0.27, 0.25).tube([[x * k, y, z * k, 0.009], [x + n[0], y + n[1], z + n[2], 0.001]], 5); } } return m; };
  const base = m => { m.paint(0.13, 0.1, 0.085).box(0, 0.012, 0, 0.46, 0.012, 0.035).box(0, 0.016, 0, 0.035, 0.012, 0.3).lathe([[0.001, 0.034], [0.06, 0.032], [0.066, 0.02]], 14); for (const s of [-1, 1]) m.box(s * 0.23, 0.03, 0, 0.03, 0.04, 0.07); for (let i = 0; i < 6; i++) m.box(0.27 + i * 0.045, 0.014, Math.sin(i) * 0.02, 0.04, 0.012, i % 2 ? 0.03 : 0.012); return m; };
  const pot = new Mesh3(); pot.paint(0.30, 0.13, 0.07).lathe([[0.05, 0.25], [0.062, 0.245], [0.052, 0.215], [0.085, 0.17], [0.112, 0.11], [0.1, 0.05], [0.066, 0.0]], 18).paint(0.4, 0.34, 0.22).lathe([[0.001, 0.275], [0.03, 0.268], [0.052, 0.245]], 12).tube([[0, 0.23, 0, 0.066], [0, 0.222, 0, 0.066]], 14).paint(0.25, 0.24, 0.23); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 0.06 + (i * 0.618 % 1) * 0.12, r = 0.095; pot.tube([[Math.cos(a) * r, y, Math.sin(a) * r, 0.004], [Math.cos(a) * (r + 0.05), y + 0.012, Math.sin(a) * (r + 0.05), 0.0015]], 5); }
  pot.paint(0.2, 0.14, 0.08); for (const s of [-1, 1]) pot.tube([[s * 0.8, -0.05, 0, 0.014], [s * 0.8, 0.2, 0, 0.011]], 6, { cap: true }); pot.paint(0.45, 0.4, 0.28).tube([[-0.8, 0.15, 0, 0.0028], [-0.05, 0.13, 0.06, 0.0028]], 4).tube([[0.05, 0.13, 0.06, 0.0028], [0.8, 0.15, 0, 0.0028]], 4);
  G = { jaws: base(jaw(0.12)).build(), shut: base(jaw(1.35)).build(), mine: pot.build() };
}
/** which: jaws, shut or mine. */
export function trapModel(which) { if (!G) build(); const o = new THREE.Mesh(G[which], M); o.castShadow = o.receiveShadow = true; return o; }
/** Keeps the drawn traps the same as those in the rules. */
export function makeTraps(scene) { const all = new Map(); return { reset() { for (const o of all.values()) scene.remove(o); all.clear(); }, update(S) { for (const q of S.traps) { const k = q.id + (q.shut ? 's' : ''); if (all.has(k)) continue; const o = trapModel(q.k === 'mine' ? 'mine' : q.shut ? 'shut' : 'jaws'); o.position.set(q.x, q.y + 0.01, q.z); o.rotation.y = q.yaw; scene.add(o); all.set(k, o); } if (all.size > S.traps.length) for (const [k, o] of all) if (!S.traps.some(q => q.id + (q.shut ? 's' : '') === k)) { scene.remove(o); all.delete(k); } } }; }
