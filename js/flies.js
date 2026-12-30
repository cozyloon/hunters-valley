// Hornets, one by one: each has a body, a waist and wings, and flies its own way around the place where the swarm is.
import { THREE, mat, shader, FOG, Mesh3 } from './gfx.js';
import { clamp } from './math.js';
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', rnd = a => (Math.random() - 0.5) * 2 * a;

export function makeFlies(scene, space, q) {
  const MOST = q.hq ? 420 : 240, FREE = q.hq ? 84 : 54, HOME = q.hq ? 26 : 16;
  // a hornet looks along -z: head, thorax, a thin waist, and the striped back body that ends in the sting
  const B = new Mesh3(), dark = [0.022, 0.013, 0.008], amber = [0.62, 0.27, 0.03], rust = [0.2, 0.065, 0.018];
  B.paint(amber).tube([[0, 0, -0.62, 0.02], [0, 0, -0.56, 0.12], [0, 0, -0.44, 0.13], [0, 0, -0.37, 0.05]], 6).paint(dark).tube([[0, 0, -0.38, 0.05], [0, 0.02, -0.26, 0.17], [0, 0.02, -0.1, 0.17], [0, 0, 0.0, 0.04]], 6);
  for (const [a, b, r, s, c] of [[0, 0.1, 0.035, 0.12, rust], [0.1, 0.22, 0.12, 0.17, amber], [0.22, 0.29, 0.17, 0.175, dark], [0.29, 0.4, 0.175, 0.155, amber], [0.4, 0.46, 0.155, 0.13, dark], [0.46, 0.56, 0.13, 0.08, amber], [0.56, 0.72, 0.08, 0.004, dark]]) B.paint(c).tube([[0, -a * 0.18, a, r], [0, -b * 0.18, b, s]], 6);
  B.paint(rust); for (const s of [-1, 1]) for (const z of [-0.28, -0.18, -0.08]) B.tube([[s * 0.08, -0.08, z, 0.016], [s * 0.2, -0.2, z + 0.08, 0.012], [s * 0.17, -0.38, z + 0.2, 0.006]], 3);
  const body = new THREE.InstancedMesh(B.build(), mat({ vertexColors: true, roughness: 0.42 }, { key: 'fly', fGlow: 'totalEmissiveRadiance += vColor.rgb*.10;' }), MOST);
  // wings beat faster than the eye: what one sees is a pale fan, now higher, now lower
  const W = new Mesh3(); for (const s of [-1, 1]) for (const [z, l, w] of [[-0.24, 0.92, 0.3], [-0.08, 0.6, 0.22]]) W.sheet([s * 0.06, 0.14, z - 0.04], [s * l, 0.24, z - w * 0.2], [s * l * 0.96, 0.24, z + w], [s * 0.06, 0.14, z + 0.08], [0, 0, 1, 1], [0, 1, 1, 0]);
  const wm = shader('uniform float uTime; attribute float aSway; varying vec2 vU; varying vec3 vP; void main(){ vU = uv; vec3 p = position; float f = fract(sin(float(gl_InstanceID)*12.9)*437.5); p.y += aSway*sin(uTime*(150. + f*60.) + f*40.)*.34; vec4 w = instanceMatrix*vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    `uniform vec3 uHorizon; varying vec2 vU; varying vec3 vP; ${FOG} void main(){ float e = smoothstep(0., .16, vU.y)*smoothstep(1., .84, vU.y)*smoothstep(1., .9, vU.x), vein = smoothstep(.42, .5, abs(fract(vU.y*3. + vU.x*.6) - .5)); gl_FragColor = vec4(withFog(uHorizon*(1.15 - vein*.5) + vec3(.06,.05,.03), vP), e*(.34 + vein*.2));${END}`, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const wings = new THREE.InstancedMesh(W.build(), wm, MOST); for (const m of [body, wings]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); } wings.renderOrder = 7;
  const all = new Map(), fallen = [], M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), V = new THREE.Vector3(); let k = 0, seen = 0;
  const born = (x, y, z, wide) => ({ x: x + rnd(wide * 0.5), y: y + rnd(wide * 0.4), z: z + rnd(wide * 0.5), vx: rnd(1), vy: rnd(1), vz: rnd(1), a: Math.random() * 6.28, b: Math.random() * 6.28, w: 2.2 + Math.random() * 3.4, r: wide * (0.35 + Math.random() * 0.65), s: 0.9 + Math.random() * 0.35, t: 0 });
  const put = (f, yaw, pitch, roll, cam) => { if (k >= MOST) return; const d = Math.hypot(f.x - cam.x, f.y - cam.y, f.z - cam.z), s = 0.031 * f.s * clamp(d * 0.17, 1, 2.3) * clamp((d - 0.22) * 4, 0.01, 1); /* further off they are drawn a little larger, or nobody would see them */ M4.compose(V.set(f.x, f.y, f.z), Q.setFromEuler(E.set(pitch, yaw, roll)), S.setScalar(s)); body.setMatrixAt(k, M4); wings.setMatrixAt(k++, M4); };
  return {
    /** Begins a picture. */
    begin() { k = 0; seen++; },
    /** The swarm with this key is here now. n: 0 to 1, how much of it is left. home: those that stay with their carrier. */
    swarm(key, x, y, z, dt, cam, n = 1, home = false) {
      const wide = home ? 0.42 : 0.46, most = Math.max(4, Math.round((home ? HOME : FREE) * n)); let g = all.get(key); if (!g) all.set(key, g = { L: [], t: 0 }); g.seen = seen; g.t += dt; const L = g.L; while (L.length < most) L.push(born(x, y, z, wide)); while (L.length > most) { const f = L.pop(); if (fallen.length < 90) { f.t = 0; f.vx += rnd(1.4); f.vz += rnd(1.4); f.spin = rnd(18); fallen.push(f); } }
      for (const f of L) { // every one steers for its own moving point, and overshoots
        const t = g.t * f.w, X = x + Math.sin(t + f.a) * f.r, Y = y + Math.sin(t * 1.37 + f.b) * f.r * 0.75, Z = z + Math.cos(t * 0.83 + f.a * 1.7) * f.r, far = Math.hypot(f.x - x, f.y - y, f.z - z); if (far > 6) Object.assign(f, born(x, y, z, wide));
        const u = Math.min(dt, 0.05), p = 46; f.vx += ((X - f.x) * p - f.vx * 6.5 + rnd(26)) * u; f.vy += ((Y - f.y) * p - f.vy * 6.5 + rnd(20)) * u; f.vz += ((Z - f.z) * p - f.vz * 6.5 + rnd(26)) * u; f.x += f.vx * u; f.y += f.vy * u; f.z += f.vz * u; const h = Math.hypot(f.vx, f.vz), to = Math.atan2(-f.vx, -f.vz); let o = to - (f.yaw ?? to); o -= Math.round(o / 6.2832) * 6.2832; f.yaw = (f.yaw ?? to) + o * Math.min(1, u * 14); put(f, f.yaw, clamp(f.vy * 0.22, -0.7, 0.7) + 0.28, clamp(-o * 1.2, -0.9, 0.9) * Math.min(1, h), cam); }
    },
    /** Everything has been said: those that were cut or burnt fall down and lie there for a while. */
    end(dt, cam) {
      for (const [key, g] of all) if (g.seen !== seen) { if (g.shut) for (const f of g.L) if (fallen.length < 90) { f.t = 0; f.spin = rnd(18); fallen.push(f); } all.delete(key); }
      for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i]; f.t += dt; if (f.t > 9) { fallen.splice(i, 1); continue; } if (!f.down) { f.vy -= 9.8 * dt * 0.6; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vx *= 1 - dt * 2; f.vz *= 1 - dt * 2; const y = space.floor(f.x, f.z, f.y, 0) + 0.008; if (f.y < y) { f.y = y; f.down = 1; f.lie = Math.random() * 6.28; } } put(f, (f.yaw || 0) + (f.down ? f.lie : f.t * f.spin), 0, f.down ? 2.7 : f.t * f.spin, cam); }
      body.count = wings.count = k; body.visible = wings.visible = k > 0; if (k) body.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
    },
    /** This swarm has been killed: what is left of it drops. */
    shut(key) { const g = all.get(key); if (g) g.shut = 1; },
    clear() { all.clear(); fallen.length = 0; body.count = wings.count = 0; }, get count() { return k; },
  };
}
