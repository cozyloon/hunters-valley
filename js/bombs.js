// The things that are thrown: an oil lamp, a fire bottle, a quarry stick and an echo stone. How they look in the hand and in the air.
import { THREE, mat, Mesh3 } from './gfx.js';
let G = null, M = null, L = null;
function build() {
  M = mat({ vertexColors: true, metalness: 0.25, roughness: 0.5 }, { key: 'bomb', fColor: 'diffuseColor.rgb *= .75 + .4*texture2D(uNoise, vW.xy*9. + vW.z*7.).g;' }); L = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lamp = new Mesh3(), glow = new Mesh3(), flask = new Mesh3(), rag = new Mesh3(), stick = new Mesh3(), spark = new Mesh3(), stone = new Mesh3();
  lamp.paint(0.06, 0.05, 0.045).lathe([[0.001, 0.125], [0.02, 0.12], [0.036, 0.09], [0.038, 0.082]], 12).lathe([[0.038, -0.03], [0.05, -0.045], [0.05, -0.085], [0.001, -0.09]], 14); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4, c = Math.cos(a) * 0.037, s = Math.sin(a) * 0.037; lamp.tube([[c, -0.035, s, 0.0026], [c, 0.085, s, 0.0026]], 5); } lamp.tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8 * 3.14; return [Math.cos(t) * 0.04, 0.09 + Math.sin(t) * 0.075, 0, 0.0024]; }), 5); glow.paint(5, 2.7, 0.95).lathe([[0.001, 0.05], [0.009, 0.02], [0.012, -0.01], [0.001, -0.03]], 8);
  flask.paint(0.05, 0.085, 0.045).lathe([[0.012, 0.13], [0.013, 0.07], [0.034, 0.035], [0.037, -0.07], [0.03, -0.085], [0.001, -0.08]], 14).paint(0.42, 0.36, 0.26).tube([[0, 0.12, 0, 0.011], [0.004, 0.15, 0.002, 0.014], [0.02, 0.165, 0.006, 0.009]], 7, { cap: true }).paint(0.4, 0.33, 0.2).lathe([[0.0385, 0.01], [0.0385, -0.045]], 14); rag.paint(4.5, 2, 0.6).tube([[0.016, 0.16, 0.005, 0.008], [0.024, 0.195, 0.006, 0.001]], 6);
  for (const [x, z] of [[0, 0.018], [-0.016, -0.009], [0.016, -0.009]]) stick.paint(0.23, 0.065, 0.04).tube([[x, -0.09, z, 0.0155], [x, 0.09, z, 0.0155]], 10, { cap: true }); stick.paint(0.3, 0.25, 0.16); for (const y of [-0.045, 0.045]) stick.lathe([[0.0355, y + 0.008], [0.0365, y], [0.0355, y - 0.008]], 14); stick.paint(0.25, 0.22, 0.17).tube([[0, 0.088, 0.018, 0.003], [0.008, 0.12, 0.02, 0.003], [-0.004, 0.15, 0.024, 0.003]], 5); spark.paint(7, 3.6, 1.2).tube([[-0.004, 0.148, 0.024, 0.005], [-0.006, 0.162, 0.025, 0.001]], 6);
  stone.paint(0.27, 0.25, 0.22).lathe([[0.001, 0.045], [0.026, 0.04], [0.043, 0.016], [0.044, -0.012], [0.03, -0.037], [0.001, -0.042]], 9).paint(0.62, 0.42, 0.17).lathe([[0.001, 0.056], [0.01, 0.054], [0.012, 0.04]], 10).paint(0.3, 0.24, 0.14).lathe([[0.0455, 0.006], [0.047, 0], [0.0455, -0.006]], 12);
  G = { lamp: [lamp.build(), glow.build()], flask: [flask.build(), rag.build()], dynamite: [stick.build(), spark.build()], decoy: [stone.build()] };
}
/** which: lamp, flask, dynamite or decoy. It stands upright around its own middle. */
export function bombModel(which) { if (!G) build(); const o = new THREE.Group(), [a, b] = G[which] || G.decoy, m = new THREE.Mesh(a, M); m.castShadow = true; o.add(m); if (b) o.add(new THREE.Mesh(b, L)); return o; }
/** Keeps what flies and lies the same as in the rules. Returns where something burns, for its light. */
export function makeBombs(scene, fx) {
  const all = new Map(), lit = [];
  return { reset() { for (const f of all.values()) scene.remove(f.o); all.clear(); },
    update(S, dt) {
      lit.length = 0; const now = new Set(); for (const b of S.bombs) { now.add(b.id); let f = all.get(b.id); if (!f) { f = { o: bombModel(b.k), a: 0, w: {} }; scene.add(f.o); all.set(b.id, f); } f.o.position.set(b.x, b.y + 0.03, b.z); if (!b.still) f.a += dt * 9; else f.a += (Math.round((f.a - 1.5) / 3.1416) * 3.1416 + 1.5 - f.a) * Math.min(1, dt * 12); f.o.rotation.set(f.a, Math.atan2(b.vx, b.vz) || 0, 0, 'YXZ');
        if (b.k !== 'decoy') { f.w.x = b.x; f.w.y = b.y + 0.1; f.w.z = b.z; if (b.k === 'dynamite') { if ((f.n = (f.n || 0) + dt) > 0.03) { f.n = 0; fx.puff(b.x, b.y + 0.12, b.z, { k: 1, r: 0.01, life: 0.25, c: [8, 4, 1], vx: (Math.random() - 0.5) * 1.6, vy: 0.6 + Math.random(), vz: (Math.random() - 0.5) * 1.6, g: 3 }); fx.puff(b.x, b.y + 0.14, b.z, { k: 0, r: 0.02, grow: 0.12, life: 0.7, c: [0.4, 0.38, 0.35], a: 0.3, vy: 0.5 }); } } else fx.flame(f.w, dt, 0.5); lit.push({ x: b.x, y: b.y + 0.2, z: b.z, p: b.k === 'dynamite' ? 0.35 : 0.8 }); } }
      for (const [id, f] of all) if (!now.has(id)) { scene.remove(f.o); all.delete(id); } return lit;
    } };
}
