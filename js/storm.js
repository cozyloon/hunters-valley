// The storm that comes with the rain: a stroke with its branches, the light it throws over the whole valley, and the thunder that arrives when sound has had the time to come.
import { THREE, U, VIEW, FOG, shader } from './gfx.js';
import { rng, clamp } from './math.js';
import { stroke, SPELL } from './rules/weather.js';
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', LINES = 15, SEG = 40, TOP = 150, SOUND = 340, FAR = VIEW * 0.82;
export function makeStorm(scene, yard, space, sound) {
  const N = LINES * (SEG + 1) * 2, pos = new Float32Array(N * 3), inf = new Float32Array(N * 2), ix = [], geo = new THREE.BufferGeometry(); for (let b = 0; b < LINES; b++) for (let s = 0; s < SEG; s++) { const i = (b * (SEG + 1) + s) * 2; ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
  const ap = new THREE.BufferAttribute(pos, 3), ai = new THREE.BufferAttribute(inf, 2); geo.setAttribute('position', ap); geo.setAttribute('aI', ai); geo.setIndex(ix); const glow = { value: 0 };
  const m = shader('attribute vec2 aI; varying vec2 vI; varying vec3 vP; void main(){ vI = aI; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); }', `uniform float uBolt; varying vec2 vI; varying vec3 vP; ${FOG} void main(){ float r = abs(vI.x), core = smoothstep(.2, .06, r), halo = pow(max(0., 1. - r), 3.); float f = 1. - clamp(fogAmount(vP), 0., 1.)*.62; gl_FragColor = vec4((vec3(5.2, 5.6, 7.4)*core + vec3(.42, .5, 1.05)*halo)*vI.y*uBolt*f*(1. - uSight*.6), 1.);${END}`, { uBolt: glow }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 11; mesh.visible = false; scene.add(mesh); const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), soft = matchMedia('(prefers-reduced-motion: reduce)').matches; let now = null, done = -1;
  /** A crooked line from a to b: the middle is moved, then the middles of the halves, and so on. */
  function crooked(r, a, b, rough) { let P = [a, b], k = rough * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (P.length < SEG + 1) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i]; Q.push([(p[0] + q[0]) / 2 + (r() - 0.5) * k, (p[1] + q[1]) / 2 + (r() - 0.5) * k * 0.35, (p[2] + q[2]) / 2 + (r() - 0.5) * k], q); } P = Q; k *= 0.54; } return Array.from({ length: SEG + 1 }, (_, i) => P[Math.round(i / SEG * (P.length - 1))]); }
  function draw(s, cam) {
    const r = rng(s.seed), base = [s.x, s.y, s.z], a = r() * 6.283, top = [s.x + Math.cos(a) * 38 * r(), s.y + TOP, s.z + Math.sin(a) * 38 * r()], L = [[crooked(r, top, base, 0.3), 1, 0.36]]; while (L.length < LINES) { const [P, l, w] = L[L.length < 7 ? 0 : r() * L.length | 0], i = 3 + (r() * (SEG - 9) | 0), p = P[i], b = r() * 6.283, long = (14 + r() * 42) * (0.4 + l * 0.6), down = 0.45 + r() * 0.6; L.push([crooked(r, p, [p[0] + Math.cos(b) * long, Math.max(s.y + 6, p[1] - long * down), p[2] + Math.sin(b) * long], 0.28), l * (0.28 + r() * 0.24), w * 0.6]); }
    // what is farther off than the eye reaches is drawn nearer and smaller: it looks the same
    L.forEach(([P, l, w], b) => { const o = b * (SEG + 1) * 2; const Q = P.map(p => { A.set(...p).sub(cam); const d = A.length(), k = Math.min(1, FAR / d); return [A.multiplyScalar(k).add(cam).toArray(), Math.max(w * k, d * k * 0.0026), k]; }); for (let i = 0; i <= SEG; i++) { A.set(...Q[i][0]); B.set(...Q[Math.min(SEG, i + 1)][0]).sub(C.set(...Q[Math.max(0, i - 1)][0])); C.copy(cam).sub(A); B.cross(C).normalize().multiplyScalar(Q[i][1] * (b ? 1 - i / SEG * 0.7 : 1) * 2.4); pos.set([A.x + B.x, A.y + B.y, A.z + B.z, A.x - B.x, A.y - B.y, A.z - B.z], (o + i * 2) * 3); const v = l * (b ? 1 - i / SEG * 0.75 : 1); inf.set([1, v, -1, v], (o + i * 2) * 2); } }); ap.needsUpdate = ai.needsUpdate = true;
  }
  function begin(s, cam, calm) {
    s.dir = 0; if (s.far || s.tree < 0) { s.x = Math.cos(s.a) * yard.half * s.d; s.z = Math.sin(s.a) * yard.half * s.d; s.y = space.ground(Math.max(-yard.half, Math.min(yard.half, s.x)), Math.max(-yard.half, Math.min(yard.half, s.z))); }
    else { const T = (yard.wood || []).filter(w => w.k === 'tree' || w.k === 'palm'), w = T[s.tree * T.length | 0] || { x: 0, z: 0, y: 0, s: 1 }; s.x = w.x; s.z = w.z; s.y = w.y + 5.5 * (w.s || 1); }
    let d = Math.hypot(s.x - cam.x, s.z - cam.z); if (!s.far && d < 34) s.far = true; /* never on top of whoever looks: it stays in the clouds for them */ s.dist = s.far ? Math.max(d, 260) : d; s.power = clamp(1.18 - s.dist / 620, 0.34, 1) * (s.far ? 0.62 : 1); s.t = 0; const r = rng(s.seed + 5); s.hits = [0]; for (let i = 1; i < s.beats; i++) s.hits.push(s.hits[i - 1] + 0.07 + r() * 0.15); if (calm || soft) s.hits.length = 1; s.calm = calm || soft; if (!s.far) draw(s, cam);
    const k = clamp(1 - s.dist / 700), at = { x: cam.x + (s.x - cam.x) / (d || 1) * Math.min(d, 60), y: cam.y + 14, z: cam.z + (s.z - cam.z) / (d || 1) * Math.min(d, 60) }, wait = s.dist / SOUND, dull = clamp((s.dist - 90) / 420), P = (n, o) => sound.play(n, { at, near: 40, far: 900, wait, ...o });
    if (!s.far && s.dist < 230) P('crack', { v: 1.05 * (1 - s.dist / 330), echo: 0.7, hush: dull * 0.5 }); P('thunder', { v: 0.42 + 0.75 * k, rate: 1.02 - dull * 0.24, hush: dull * 0.8, echo: 0.6, wait: wait + (s.dist < 230 ? 0.12 : 0) }); if (k > 0.45) P('boom', { v: 0.6 * k, rate: 0.55, hush: 0.5, echo: 1, wait: wait + 0.16 });
  }
  return { reset() { now = null; done = -1; mesh.visible = false; },
    get now() { return now; }, prime: [[geo, m]],
    /** secs: since the start of the hunt, the same for everybody. Gives how bright the flash is, and from where it comes. */
    update(on, seed, secs, cam, dt, calm) {
      if (!on) { now = null; mesh.visible = false; return null; } const n = Math.floor(secs / SPELL); if (n !== done) { const s = stroke(seed, n); if (!s || secs > s.at + 1) done = n; else if (secs >= s.at) { done = n; begin(now = s, cam, calm); } }
      if (!now) return null; const s = now; s.t += dt; let v = 0; for (const [i, h] of s.hits.entries()) if (s.t >= h) v = Math.max(v, (i ? 0.62 + 0.3 * ((s.seed >> i) & 1) : 1) * Math.exp(-(s.t - h) * (s.calm ? 5 : 15))); v = Math.max(v, 0.16 * Math.exp(-s.t * 3.2)); if (s.t > 1.3) { now = null; mesh.visible = false; return null; }
      mesh.visible = !s.far && v > 0.03; glow.value = Math.min(1, v * 1.3); const l = Math.hypot(s.x - cam.x, s.z - cam.z) || 1; return { v: v * s.power * (s.calm ? 0.4 : 1), x: (s.x - cam.x) / l, z: (s.z - cam.z) / l };
    } };
}
