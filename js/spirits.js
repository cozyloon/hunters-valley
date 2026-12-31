// Mohini and Kalu Kumaraya as they are seen and heard: how they stand, walk, strike, breathe, go out of sight or into the ground, and fall.
import { THREE, shader, FOG } from './gfx.js';
import { J } from './bodies.js';
import { forge, fill } from './forge.js';
import { beastly, shaped } from './beast.js';
import { REST, eul, follow, reach } from './dead.js';
import { MOHINI } from './rules/mohini.js';
import { KALU } from './rules/kalu.js';
import { clamp, damp, lerp, smooth } from './math.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), SKULL = V(0, 1.62, 0.03), qa = Q(), qb = Q(), a = V(), b = V(), c = V(), x1 = V(), UP = V(0, 1, 0), m1 = new THREE.Matrix4();
/** Between keys: [time, x, y, z], ... */
const key = (t, ...p) => { let i = 0; while (i < p.length - 1 && t > p[i + 1][0]) i++; const A = p[i], Z = p[Math.min(i + 1, p.length - 1)], u = Z[0] > A[0] ? smooth(0, 1, clamp((t - A[0]) / (Z[0] - A[0]))) : 1; return [1, 2, 3].map(k => lerp(A[k] || 0, Z[k] || 0, u)); };
/** The right hand as it was modelled: the fingers go down the arm (d), the blade forward (z). */
const HAND = (() => { const d = V(-Math.sin(0.7), -Math.cos(0.7), 0), z = V(0, 0, 1); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(d, z), d, z)).invert(); })();
/** Turns the right hand so that the blade points along dir, the knuckles as near to where the arm points as that allows. */
function wield(B, dir, k) { a.copy(B[10].position).sub(B[9].position).normalize(); b.copy(dir).normalize(); const along = a.dot(b); if (along > 0.72) { b.addScaledVector(a, -(along - 0.72)).normalize(); } c.copy(a).addScaledVector(b, -a.dot(b)).normalize(); x1.crossVectors(c, b); qa.setFromRotationMatrix(m1.makeBasis(x1, c, b)).multiply(HAND); B[10].quaternion.slerp(qa, k); }

/** Everything that differs between the two. set: writes a pose into p for the state of o. */
const WHO = {
  mohini: { size: 1.035, area: MOHINI, stride: 0.13, lift: 0.05, pace: 3.4, knee: 0.7, out: 0.55,
    set(o, T, p, n, run) {
      const st = o.st, t = o.t, br = Math.sin(n * 1.7), W = T.mohini.time; p.lean = 0.1 + run * 0.12; p.hx = 0.22; p.hz = Math.sin(n * 0.7) * 0.14; p.hy = Math.sin(n * 0.43) * 0.25; p.side = Math.sin(n * 0.8) * 0.025;
      p.L.set(0.27, 0.87 + 0.01 * br, 0.1); p.R.set(-0.27, 0.87 - 0.01 * br, 0.12); // the arms hang, the head is bowed: that is how she is found
      if (st === 'hunt' || st === 'home') { const k = st === 'hunt' ? 1 : 0; p.L.lerp(a.set(0.19, 1.12 + 0.03 * br, 0.4), k); p.R.lerp(a.set(-0.21, 1.2 - 0.03 * br, 0.43), k); p.hx = 0.05; p.hz = 0.24 + Math.sin(n * 13) * 0.02 * Math.max(0, Math.sin(n * 0.9)); p.hy = Math.sin(n * 0.5) * 0.1; }
      switch (st) {
        case 'roar': { const k = smooth(0, 0.35, t) * (1 - smooth(0.95, 1.2, t)); p.lean = lerp(p.lean, -0.16, k); p.hx = lerp(0.1, -0.5, k); p.hz = 0.1; p.hy = Math.sin(n * 31) * 0.05 * k; p.both(lerp(0.27, 0.55, k), lerp(0.87, 1.0, k), lerp(0.1, 0.05, k)); break; }
        case 'claw': { const w = W.claw; p.R.set(...key(t, [0, -0.24, 1.1, 0.35], [w * 0.7, -0.52, 1.62, -0.02], [w, -0.12, 1.3, 0.55], [w + 0.14, 0.26, 0.95, 0.4], [w + 0.7, -0.21, 1.1, 0.4])); p.L.set(0.3, 1.05, 0.2); p.twist = key(t, [0, 0], [w * 0.7, -0.5], [w + 0.1, 0.55], [w + 0.7, 0])[0]; p.lean = 0.18; p.fast = 30; break; }
        case 'breathe': { const w = W.breath, k = smooth(0, w * 0.9, t), g = smooth(w, w + 0.16, t) * (1 - smooth(w + 1.15, w + 1.5, t)); p.lean = lerp(-0.2 * k, 0.32, g); p.hx = lerp(-0.42 * k, -0.02, g); p.hz = 0; p.hy = Math.sin(n * 4) * 0.12 * g; p.both(lerp(0.3, 0.42, g), lerp(0.95 + 0.2 * k, 0.85, g), lerp(0.12, -0.22, g)); p.fast = 11; break; }
        case 'fade': { const k = smooth(0, 0.5, t); p.hx = 0.45 * k; p.L.lerp(a.set(0.05, 1.5, 0.2), k); p.R.lerp(a.set(-0.05, 1.5, 0.21), k); p.el = lerp(p.el, 0.22, k); break; } // both hands before the face, and she is gone
        case 'grasp': { const w = W.grasp, k = smooth(w * 0.55, w, t) * (1 - smooth(w + 0.25, w + 0.6, t)); p.lean = lerp(0, 0.34, k); p.both(lerp(0.42, 0.11, k), lerp(1.55, 1.42, k), lerp(0.18, 0.6, k)); p.hx = -0.2; p.hz = 0.3; p.fast = 26; break; }
        case 'reel': case 'daze': { const e = st === 'reel' ? 0.85 : T.mohini.caught, k = 1 - smooth(e - 0.35, e, t); p.lean = lerp(0.1, -0.24, k); p.twist = 0.4 * k + Math.sin(n * 10) * 0.12 * k; p.L.lerp(a.set(0.1, 1.5, 0.22), k); p.R.lerp(a.set(-0.4, 1.12, 0.2), k); p.hx = -0.35 * k; p.fast = 18; break; }
      }
    } },
  kalu: { size: 1.15, area: KALU, stride: 0.27, lift: 0.1, pace: 2.05, knee: 0.35, out: 0.5,
    set(o, T, p, n, run) {
      const st = o.st, t = o.t, br = Math.sin(n * 1.5), W = T.kalu.time; p.lean = 0.02 + run * 0.16; p.hx = 0.05; p.hy = Math.sin(n * 0.6) * 0.3 * (1 - run); p.L.set(0.33, 0.9 + 0.01 * br, 0.06); p.R.set(-0.33, 0.92, 0.12); p.blade.set(-0.12, -0.45, 1); p.held = 1;
      if (run > 0.05) { p.R.lerp(a.set(-0.4, 0.95, -0.06), run); p.blade.set(-0.25, -0.35, 0.9); p.L.lerp(a.set(0.3, 1.02, 0.2), run); } if (st === 'hunt') { p.hx = -0.02; p.hy = 0; }
      switch (st) {
        case 'roar': { const k = smooth(0, 0.35, t) * (1 - smooth(0.95, 1.2, t)); p.lean = lerp(p.lean, -0.14, k); p.hx = lerp(0, -0.42, k) + 0.05 * k * Math.sin(n * 24); p.hy = 0; p.L.lerp(a.set(0.52, 1.0, 0.16), k); p.R.lerp(a.set(-0.52, 1.02, 0.14), k); p.blade.set(-0.6, -0.5, 0.8); break; }
        case 'claw': { const w = W.cut, z = w + 0.5; p.R.set(...key(t, [0, -0.36, 1.0, 0.2], [w * 0.72, -0.56, 1.6, -0.05], [w, -0.28, 1.35, 0.52], [w + 0.13, 0.22, 1.02, 0.42], [z - 0.12, 0.34, 1.12, 0.2], [z, 0.04, 1.2, 0.54], [z + 0.13, -0.46, 1.1, 0.34], [z + 0.55, -0.36, 0.95, 0.12])); p.blade.set(...key(t, [0, -0.3, 0.3, 1], [w * 0.72, -0.35, 0.9, -0.5], [w, -0.2, 0.25, 1], [w + 0.13, 0.95, -0.35, 0.45], [z - 0.12, 0.9, 0.2, -0.3], [z, 0.3, 0.05, 1], [z + 0.13, -0.95, 0, 0.4], [z + 0.55, -0.2, -0.4, 1])); p.L.set(0.4, 1.12, 0.12); p.twist = key(t, [0, 0], [w * 0.72, -0.55], [w + 0.12, 0.6], [z - 0.1, 0.55], [z + 0.12, -0.5], [z + 0.5, 0])[0]; p.lean = 0.16; p.fast = 34; break; }
        case 'thrust': { const w = W.thrust; p.R.set(...key(t, [0, -0.36, 1.0, 0.1], [w * 0.7, -0.4, 1.28, -0.2], [w, -0.1, 1.32, 0.62], [w + 0.2, -0.12, 1.28, 0.58], [w + 0.6, -0.34, 0.95, 0.12])); p.blade.set(...key(t, [0, 0, 0.1, 1], [w * 0.7, 0.08, 0.05, 1], [w, 0.04, 0, 1], [w + 0.6, -0.1, -0.4, 1])); p.L.set(0.36, 1.25, key(t, [0, 0.3], [w * 0.7, 0.45], [w, -0.1], [w + 0.6, 0.1])[0]); p.twist = key(t, [0, 0], [w * 0.7, -0.6], [w, 0.45], [w + 0.6, 0])[0]; p.lean = key(t, [0, 0.05], [w * 0.7, -0.02], [w, 0.42], [w + 0.55, 0.1])[0]; p.fast = 34; break; }
        case 'snuffing': { const k = smooth(0, 0.35, t) * (1 - smooth(W.snuff + 0.15, W.snuff + 0.45, t)), shut = smooth(W.snuff - 0.12, W.snuff, t); p.L.lerp(a.set(0.2, 1.72 - 0.1 * shut, 0.42), k); p.hx = -0.3 * k; p.hy = 0; p.twist = 0.25 * k; break; }
        case 'sink': case 'rise': { const k = st === 'sink' ? smooth(0, 0.35, t) : 1 - smooth(0.2, 0.55, t); p.lean = 0.1 + 0.16 * k; p.hx = 0.2 * k; p.L.lerp(a.set(0.3, 1.05, 0.3), k); p.R.lerp(a.set(-0.34, 1.15, 0.2), k); p.blade.set(-0.2, 0.9, 0.5); break; }
        case 'reel': case 'daze': { const e = st === 'reel' ? 0.85 : T.kalu.caught, k = 1 - smooth(e - 0.4, e, t); p.lean = lerp(0.05, st === 'reel' ? -0.22 : 0.42, k); p.drop = st === 'daze' ? 0.16 * k : 0; p.twist = 0.35 * k + Math.sin(n * 9) * 0.08 * k; p.L.lerp(a.set(0.1, st === 'daze' ? 1.38 : 1.62, 0.32), k); p.R.lerp(a.set(-0.5, 0.85, 0.1), k); p.blade.set(-0.3, -0.7, 0.7); p.hx = -0.25 * k; p.fast = 18; break; }
      }
    } },
};

export function makeSpirits(scene, q, space) {
  /** One of them. look: from WHO. */
  function one(name) {
    const L = WHO[name], g = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(V(0, 1, 0), 3); const own = { uAsh: { value: 0 }, uGone: { value: 0 }, uMelt: { value: 0 }, uVeil: { value: 0 } }; let made = null;
    const root = new THREE.Group(), B = J.map(j => { const n = new THREE.Bone(); n.position.set(...j); root.add(n); return n; }), mesh = new THREE.SkinnedMesh(g); mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = g.boundingSphere; mesh.frustumCulled = false; root.add(mesh); root.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(B)); root.visible = false; root.scale.setScalar(L.size); scene.add(root);
    /** Asked for once the menu stands. When the file cannot be had, the older carved body of Riri Yaka stands in. */
    const ready = () => (made ||= shaped(name, g).then(async I => { mesh.material = await beastly(own, q.skin < 2048); g.setIndex(I[q.hq ? 0 : 1]); }).catch(async e => { console.warn(`An older body is used for ${name}.`, e); for (const n in g.attributes) g.deleteAttribute(n); fill(g, await forge('riri', q.hq ? 0.014 : 0.019, q.hq ? 0.0075 : 0.0105)); mesh.material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }); }));
    const F = { ph: 0, t: Math.random() * 9, lean: 0, drop: 0, twist: 0, side: 0, hx: 0, hy: 0, hz: 0, L: V(0.27, 0.87, 0.1), R: V(-0.27, 0.87, 0.1), blade: V(0, -0.4, 1), off: V(), ash: 0, gone: 0, veil: 0, down: 0 }, p = { L: V(), R: V(), blade: V(0, -0.4, 1), both(x, y, z) { p.L.set(x, y, z); p.R.set(-x, y, z); } };
    function pose(o, x, y, z, yaw, dt, D) {
      const st = o.st, t = o.t; if (!g.index || st === 'under' || st === 'gone' && F.gone >= 1) { root.visible = false; F.down = 1; return; } root.visible = true; F.t += dt; const sp = Math.abs(o.sp), run = clamp((sp - 1.3) / 2.6), sw = clamp(sp / 0.7), n = F.t; F.ph += sp * dt * L.pace; const ph = F.ph, dead = st === 'fall' || st === 'ash' || st === 'gone';
      Object.assign(p, { lean: 0.05, drop: 0.01 + run * 0.035, twist: 0, side: 0, hx: 0, hy: 0, hz: 0, fast: 11, el: L.out }); L.set(o, D, p, n, run); if (dead) { const k = st === 'fall' ? smooth(0.05, 0.9, t) : 1; p.lean = lerp(0.1, 0.8, k); p.drop = 0.46 * k; p.twist = p.side = p.hy = 0; p.both(lerp(0.4, 0.28, k), lerp(0.85, 0.2, k), lerp(0.2, 0.48, k)); p.hx = 0.35 * k; p.blade.set(-0.5, -0.12, 1); p.fast = 13; }
      const E = r => 1 - Math.exp(-r * dt); for (const k of ['lean', 'drop', 'twist', 'side']) F[k] = damp(F[k], p[k], p.fast, dt); for (const k of ['hx', 'hy', 'hz']) F[k] = damp(F[k], p[k], 9, dt); F.L.lerp(p.L, E(p.fast)); F.R.lerp(p.R, E(p.fast)); F.blade.lerp(p.blade, E(p.fast * 1.1));
      const bob = Math.abs(Math.sin(ph)) * 0.022 * sw; for (let pass = 0; pass < 2; pass++) {
        if (!pass) F.off.set(0, 0, 0); B[0].position.set(Math.sin(ph) * 0.016 * sw + F.off.x, 0.925 - F.drop + bob + F.off.y, -0.02 + F.off.z); eul(B[0].quaternion, F.lean * 0.4, F.twist * 0.25 + Math.sin(ph) * 0.1 * sw, F.side + Math.sin(ph) * 0.03 * sw); follow(B, 1, 0, qa.copy(B[0].quaternion).multiply(eul(qb, F.lean * 0.35 + Math.sin(n * 1.7) * 0.012, F.twist * 0.35, F.side * 0.5))); follow(B, 2, 1, qa.copy(B[1].quaternion).multiply(eul(qb, F.lean * 0.4 + Math.sin(n * 1.7 + 0.5) * 0.016, F.twist * 0.4 - Math.sin(ph) * 0.13 * sw, 0))); follow(B, 3, 2, qa.copy(B[2].quaternion).multiply(eul(qb, -F.lean * 0.4 + F.hx * 0.35, F.hy * 0.35, F.hz * 0.4))); follow(B, 4, 3, qa.copy(B[3].quaternion).multiply(eul(qb, -F.lean * 0.5 + F.hx * 0.65, F.hy * 0.65, F.hz * 0.6)));
        if (!pass && ['lurk', 'home', 'hunt', 'claw', 'rest', 'snuffing'].includes(st)) { a.copy(SKULL).sub(REST[4]).applyQuaternion(B[4].quaternion).add(B[4].position); F.off.set(clamp(-a.x, -0.06, 0.06), clamp(L.area.head[1] / L.size - a.y, -0.05, 0.03), clamp(L.area.head[0] / L.size - a.z, -0.12, 0.12)); } else break; }
      for (const s of [0, 1]) { follow(B, 5 + s * 3, 2); reach(B, s, c.copy(s ? F.R : F.L).applyAxisAngle(UP, F.twist * 0.25), a.set(s ? -p.el : p.el, -0.15 - Math.max(0, L.out - p.el) * 2.4, -0.9 + Math.max(0, L.out - p.el) * 2)); } if (name === 'kalu') wield(B, F.blade, 1);
      for (const s of [0, 1]) { const sg = s ? -1 : 1, i = 11 + s * 3; follow(B, i, 0); const u = ph + (s ? 3.14 : 0), len = (L.stride * (0.55 + run * 0.6)) * sw; c.set(sg * 0.098, 0.085 + Math.max(0, Math.cos(u)) * (L.lift + run * L.lift) * sw, Math.sin(u) * len - 0.02 - (1 - sw) * 0.05 * sg); if (st === 'thrust') c.z += (s ? -0.26 : 0.34) * smooth(0.3, 0.6, t) * (1 - smooth(0.85, 1.15, t)); if (dead) c.lerp(b.set(sg * 0.15, 0.09, -0.4), st === 'fall' ? smooth(0.05, 0.8, t) : 1); reach(B, 2 + s, c, a.set(sg * 0.18, 0, 1)); eul(B[i + 2].quaternion, Math.max(0, Math.cos(u)) * 0.45 * sw + (dead ? 0.7 : 0), sg * 0.12, 0); }
      const tip = st === 'fall' ? smooth(0.8, 1.7, t) ** 2 : dead ? 1 : 0; root.position.set(x, y, z); qa.setFromAxisAngle(UP, yaw + Math.PI); if (tip) { qb.setFromAxisAngle(a.set(0, 0, 1), tip * 1.25); qa.multiply(qb); root.position.y += tip * 0.03; } root.quaternion.copy(qa);
      // she goes out of sight like breath on a window; he goes into the ground and turns to nothing but dark on the way
      const veil = st === 'fade' ? smooth(0.15, 0.7, t) * 0.96 : st === 'veil' ? 0.96 : st === 'grasp' ? 0.96 * (1 - smooth(0.02, 0.28, t)) : 0; F.veil = damp(F.veil, veil, 14, dt); own.uVeil.value = F.veil < 0.02 ? 0 : F.veil; mesh.castShadow = F.veil < 0.4; F.down = st === 'sink' ? smooth(0.08, 0.5, t) : st === 'rise' ? 1 - smooth(0.02, 0.42, t) : 0; root.position.y -= F.down * 2.3; own.uMelt.value = Math.min(1, F.down * 2.2);
      F.ash = damp(F.ash, st === 'ash' || st === 'gone' ? 1 : 0, 0.8, dt); own.uAsh.value = F.ash; F.gone = st === 'gone' ? Math.min(1, F.gone + dt / 3.2) : 0; own.uGone.value = F.gone; root.updateMatrixWorld(true);
    }
    return { root, mesh, own, pose, F, bones: B, ready, spot: (i, out = V()) => out.setFromMatrixPosition(B[[2, 4, 6, 9, 1, 12, 15][i % 7]].matrixWorld), hide() { root.visible = false; F.gone = F.ash = F.veil = 0; }, throwing() {} };
  }
  const mohini = one('mohini'), kalu = one('kalu');
  // the shadow that runs over the ground: darkness with torn edges that reach out behind it
  const pg = new THREE.PlaneGeometry(2, 2, 8, 8).rotateX(-Math.PI / 2), flat = pg.attributes.position.array.slice(), pool = new THREE.Mesh(pg, shader('varying vec2 vU; varying vec3 vP; void main(){ vU = uv*2. - 1.; vec4 p = modelMatrix*vec4(position,1.); vP = p.xyz; gl_Position = projectionMatrix*viewMatrix*p; }', `uniform sampler2D uNoise; uniform float uTime, uK; varying vec2 vU; varying vec3 vP; ${FOG} void main(){ float an = atan(vU.y, vU.x), r = length(vU), n = texture2D(uNoise, vec2(an*.32, r*.35 - uTime*.35)).r*.6 + texture2D(uNoise, vP.xz*1.7 + uTime*.05).g*.4; float a = smoothstep(uK, uK*.25, r + (n - .45)*.75)*smoothstep(1., .8, r)*.94; if (a < .01) discard; gl_FragColor = vec4(withFog(vec3(.0011,.0009,.0010), vP), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, { uK: { value: 0 } }, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pool.frustumCulled = false; pool.renderOrder = 3; pool.visible = false; scene.add(pool); let wide = 0, past = null, turn = 0, long = 1;
  return {
    mohini, kalu, pool, ready: () => Promise.all([mohini.ready(), kalu.ready()]),
    /** What belongs to them in the air and on the ground. o: the demon. x y z yaw: where it is drawn. */
    around(name, o, x, y, z, yaw, dt, D, fx, sight = 0) {
      const down = o && name === 'kalu' ? (o.st === 'under' ? 1 : o.st === 'sink' ? smooth(0, 0.4, o.t) : o.st === 'rise' ? 1 - smooth(0.25, 0.6, o.t) : 0) : 0; wide = damp(wide, down * 0.95, 16, dt); pool.visible = wide > 0.02; pool.material.uniforms.uK.value = wide;
      if (pool.visible) { if (past && down) { const dx = x - past.x, dz = z - past.z, l = Math.hypot(dx, dz) / Math.max(dt, 1e-3); if (l > 1) { turn = Math.atan2(-dx, -dz); long = damp(long, 1.5, 12, dt); } else long = damp(long, 1, 8, dt); } (past ||= {}).x = x; past.z = z; if (Math.random() < dt * 40) { const r = Math.random() * 6.28; fx.puff(x + Math.cos(r) * 0.6, y + 0.05, z + Math.sin(r) * 0.6, { k: 0, r: 0.12, grow: 0.4, life: 0.7, c: [0.012, 0.011, 0.012], a: 0.5, vy: 0.5 + Math.random() * 0.5, drag: 1.5 }); }
        const P = pg.attributes.position, s = Math.sin(turn), q = Math.cos(turn); for (let i = 0; i < P.count; i++) { const u = flat[i * 3] * 1.15, w = flat[i * 3 + 2] * 1.25 * long, X = x + u * q + w * s, Z = z - u * s + w * q, h = space.floor(X, Z, y + 0.7); P.setXYZ(i, X, (Math.abs(h - y) < 0.9 ? h : y) + 0.035, Z); } P.needsUpdate = true; /* it lies on the ground as the ground is */ } else past = null;
      if (!o || name !== 'mohini') return; const s = Math.sin(yaw), q = Math.cos(yaw), T = D.mohini.time.breath;
      if (o.st === 'breathe' && o.t > T && o.t < T + D.mohini.breath.lasts) for (let i = Math.random() < dt * 90 ? 2 : 1; i--;) { const w = (Math.random() - 0.5) * 0.75, v = 4.4 + Math.random() * 1.8, dx = -Math.sin(yaw + w), dz = -Math.cos(yaw + w); fx.puff(x - s * 0.35, y + 1.5, z - q * 0.35, { k: 0, r: 0.1, grow: 1.1 + Math.random() * 0.5, life: 1.5 + Math.random() * 0.8, c: [0.12, 0.145, 0.055], a: 0.3, vx: dx * v, vz: dz * v, vy: -0.25 + Math.random() * 0.3, drag: 1.25, g: 0.05 }); }
      // where she stands unseen the air is cold: a little breath, more of it for whoever looks with Demon Sight
      if ((o.st === 'veil' || o.st === 'fade') && Math.random() < dt * (7 + 26 * sight)) fx.puff(x + (Math.random() - 0.5) * 0.4, y + 0.3 + Math.random() * 1.4, z + (Math.random() - 0.5) * 0.4, { k: 0, r: 0.09, grow: 0.3, life: 0.9, c: [0.42, 0.44, 0.46], a: 0.1 + 0.25 * sight, vy: 0.12, drag: 1 });
    },
    hide() { mohini.hide(); kalu.hide(); pool.visible = false; wide = 0; },
    /** What is heard of them. P: plays a sound. o: where and how far. Answers false for what is not theirs. */
    heard(e, { P, o, jolt, once, fallen, fx, d }) {
      const A = o.at, near = { ...o, near: 4, far: 70 }; switch (e.what) {
        case 'wail': P('wail', { ...o, v: 1 }); P('exhale', { ...o, v: 0.5, rate: 0.8 }); jolt(0.7); once('mohini', 'Voices will call you. Only the weeping is hers. Fire keeps her in sight.', 6); break;
        case 'weep': P('weep', { ...o, near: e.v ? 6 : 4.5, far: 60, v: e.v ? 1 : 0.8 }); break; case 'sigh': P('exhale', { ...near, v: 0.45, rate: 1.15 }); break;
        case 'lure': P(['cough', 'hurt', 'cock', 'groan'][e.v] || 'cough', { ...o, near: 5, far: 70, v: 0.85, rate: 0.96 + Math.random() * 0.08, echo: 0.35 }); break;
        case 'fade': P('inhale', { ...o, v: 0.9 }); for (let i = 0; i < 9; i++) fx.puff(A.x + (Math.random() - 0.5) * 0.5, A.y - 1.2 + Math.random() * 1.5, A.z + (Math.random() - 0.5) * 0.5, { k: 0, r: 0.14, grow: 0.6, life: 0.9 + Math.random() * 0.5, c: [0.5, 0.51, 0.52], a: 0.26, vy: 0.2, drag: 1 }); break;
        case 'shown': P('wail', { ...o, v: 1, rate: 1.22 }); jolt(1); break; case 'found': P('wail', { ...o, v: 0.7, rate: 1.4 }); P('exhale', { ...o, v: 0.8 }); break;
        case 'inhale': P('inhale', { ...o, v: 1 }); break; case 'breath': P('exhale', { ...o, v: 1, rate: 0.9 }); P('hiss', { ...o, v: 0.35, rate: 0.7 }); once('breath', 'Her breath is poison. Step aside.', 4); break;
        case 'laugh': P('laugh', { ...o, v: 1 }); jolt(0.6); once('kalu', 'He walks through the ground as a shadow. A burning lamp or a fire holds him.', 6); break; case 'hum': P('laugh', { ...near, v: 0.4, rate: 0.78 }); break; case 'breathing': P('exhale', { ...near, v: 0.5, rate: 0.7 }); break;
        case 'sink': P('swing', { ...o, v: 0.8, rate: 0.36 }); P('inhale', { ...o, v: 0.7, rate: 0.6 }); break; case 'risen': P('swing', { ...o, v: 1, rate: 0.42 }); P('exhale', { ...o, v: 0.8, rate: 0.7 }); P('mEarth', { ...o, v: 0.7, rate: 0.7 }); jolt(0.7); break;
        case 'reach': P('inhale', { ...o, v: 0.6, rate: 0.8 }); break; case 'snuff': P('swing', { ...o, near: 6, v: 0.7, rate: 0.6 }); P('exhale', { ...o, near: 6, v: 0.7, rate: 1.3 }); for (let i = 0; i < 6; i++) fx.puff(A.x, A.y, A.z, { k: 0, r: 0.05, grow: 0.25, life: 1.3 + Math.random() * 0.6, c: [0.12, 0.115, 0.11], a: 0.5, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3, vy: 0.45, drag: 0.8 }); break;
        case 'burnt': P('sear', { ...o, v: 0.6, rate: 0.7 }); once('light', 'The light holds him. Now.', 3); break; case 'thrown': P('sear', { ...o, v: 1, rate: 0.7 }); P('laugh', { ...o, v: 0.5, rate: 1.4 }); P('mEarth', { ...o, v: 1, rate: 0.7 }); fx.burst(A.x, A.y - 1.3, A.z, 0.9, [0.03, 0.028, 0.035]); break;
        case 'draw': P(o.kalu ? 'blade' : 'hiss', { ...o, v: o.kalu ? 0.7 : 0.6, rate: o.kalu ? 0.8 : 1.2 }); break; case 'rip': P(o.kalu ? 'blade' : 'swing', { ...o, v: 1, rate: o.kalu ? 1 : 1.25 }); break;
        case 'pain': P(o.kalu ? 'die' : 'wail', { ...o, v: 0.9, rate: o.kalu ? 0.68 : 1.3 }); break; case 'tread': P('mEarth', { ...o, near: 4, v: e.v > 2.4 ? 0.5 : 0.28, rate: 0.95 }); break;
        case 'perish': P(o.kalu ? 'die' : 'wail', { ...o, v: 1, rate: o.kalu ? 0.52 : 0.7 }); P(o.kalu ? 'laugh' : 'weep', { ...o, v: 0.6, rate: 0.7, wait: 1 }); P('thud', { ...o, v: 0.9, wait: 1.3 }); fallen(d); break; default: return false;
      } return true;
    },
  };
}
