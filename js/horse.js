// The horse at a way out: a free model with real movements (tools/ways/horse.py), which rears when it is frightened. Two for every hunt at most, and only those near enough move.
import { THREE } from './gfx.js';
import { thing } from './thing.js';
import { clamp, damp, smooth } from './math.js';

const SIZE = 0.0093, MID = 30, FRONT = [25, 32], HIND = [38, 50];
/** Skin, leather, and hair as single strands: aM tells which, aS where on a lock. */
export const LOOK = {
  vHead: 'attribute float aM; attribute vec2 aS; varying float vM; varying vec2 vS; varying vec3 vR;', vPos: 'vM = aM; vS = aS; vR = position;', fHead: 'varying float vM; varying vec2 vS; varying vec3 vR; float hR = .62;',
  fColor: /* glsl */`if (vM < .5) { float a = texture2D(uNoise, vR.zy*.013).r, b = texture2D(uNoise, vR.xy*.045 + vR.z*.03).g; diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.35,.5,.15))), diffuseColor.rgb, .72)*vec3(.60,.62,.56)*(.62 + .55*a + .15*b); float mud = (1. - smoothstep(12., 58., vR.y))*smoothstep(.30, .62, b + a*.3); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.085,.055,.034), mud*.75); hR = .60 + mud*.3; }
    else if (vM < 1.5) { float a = texture2D(uNoise, vR.zy*.06 + vR.x*.05).r; diffuseColor.rgb = vec3(.050,.028,.016)*(.6 + .9*a); hR = .52; }
    else { float x = vS.x*9., n = texture2D(uNoise, vec2(x*2.1, vS.y*.10 + x*.03)).r*.62 + texture2D(uNoise, vec2(x*5.3 + .4, vS.y*.21)).g*.38, tip = vM > 2.5 ? vS.y*vS.y : vS.y, edge = abs(fract(x*.5 + .02) - .5)*2.; if (n < .30 + .30*tip) discard; diffuseColor.rgb = mix(vec3(.006,.005,.0045), vec3(.030,.020,.014), smoothstep(.35, .75, n)*(.5 + .5*vS.y)); hR = .78; }`,
  fRough: 'roughnessFactor = hR;',
};

/** Fetches it. small: smaller pictures. Answers with a maker of horses. */
export async function loadHorse(small) {
  const [q, b] = await Promise.all([thing('horse', small, { side: THREE.DoubleSide }, LOOK), fetch('art/ways/horse-moves.bin').then(r => { if (!r.ok) throw new Error(`horse-moves ${r.status}`); return r.arrayBuffer(); })]);
  const [nj, m, hz, hip] = new Uint32Array(b, 0, 4); let o = 16; const part = (T, k) => { const a = new T(b, o, k); o += Math.ceil(a.byteLength / 4) * 4; return a; }, up = part(Uint8Array, nj), ib = part(Float32Array, nj * 16), rest = part(Float32Array, nj * 3), hips = part(Float32Array, (m + 1) * 3), Q = part(Int16Array, (m + 1) * nj * 4);
  const inv = Array.from({ length: nj }, (_, i) => new THREE.Matrix4().fromArray(ib, i * 16)), ball = new THREE.Sphere(new THREE.Vector3(0, 110, 60), 200), A = new THREE.Quaternion(), C = new THREE.Quaternion(), R = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3();
  const get = (q, f, j) => q.fromArray(Q, (f * nj + j) * 4).normalize();
  return { g: q.g, m: q.m, make(first = Math.random(), skin = q.m) {
    const bones = Array.from({ length: nj }, () => new THREE.Bone()), root = new THREE.Group(), mesh = new THREE.SkinnedMesh(q.g, skin); bones.forEach((n, i) => { n.position.fromArray(rest, i * 3); (up[i] < nj ? bones[up[i]] : mesh).add(n); }); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.boundingSphere = ball; mesh.scale.setScalar(SIZE); mesh.rotation.y = Math.PI; mesh.position.z = MID * SIZE; root.add(mesh); let t = first * m / hz, held = 0;
    return { root, mesh,
      /** fear: 0 calm, 1 terrified; high: how far it stands up on its hind legs, 0 to 1. */
      update(dt, fear = 0, high = 0) {
        held += dt; if (!high && held < 0.03) return; t = (t + held * (1 + fear * 0.6)) % (m / hz); held = 0; const f = t * hz, a = f | 0, c = (a + 1) % m, k = f - a; for (let j = 0; j < nj; j++) bones[j].quaternion.copy(get(A, a, j)).slerp(get(C, c, j), k); const H = bones[hip]; H.position.fromArray(hips, a * 3).lerp(V.fromArray(hips, c * 3), k);
        if (high > 0.001) { const p = high * 0.72, was = A.copy(H.quaternion), legs = HIND.map(j => bones[j]); // it turns about its hips; the hind legs stay where they stand
          V.set(0, -15, -25).applyAxisAngle(X, -p); H.position.y += -15 - V.y - high * 7; H.position.z += -25 - V.z; H.quaternion.premultiply(R.setFromAxisAngle(X, -p)); C.copy(H.quaternion).invert().multiply(was); for (const l of legs) l.quaternion.premultiply(C); const fold = smooth(0.1, 0.75, high); for (const s of FRONT) for (let j = s; j < s + 5; j++) bones[j].quaternion.slerp(get(C, m, j), fold * (s === FRONT[0] ? 1 : 0.8 + 0.2 * Math.sin(t * 9))); }
      },
      /** On the ground, on its side. How it breathes and throws itself about when somebody is near (pain 0 to 1), and how it goes limp. first: at once, without a way there. */
      lie: (() => { const P = Array.from({ length: nj }, () => new THREE.Quaternion()), I = new THREE.Quaternion(), ax = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1); let s = 0, pain = 0, life = 1;
        const above = j => { P[j].identity(); for (let k = up[j]; k < nj; k = up[k]) P[j].premultiply(bones[k].quaternion); return P[j]; }, tilt = (j, axis, a) => { const p = above(j); bones[j].quaternion.premultiply(R.setFromAxisAngle(ax.copy(axis).applyQuaternion(I.copy(p).invert()), a)); };
        const lift = new THREE.Vector3(0, 0.75, -0.66);
        return (dt, alive, hurt, first) => { s += dt; pain = first ? (alive ? hurt : 0) : damp(pain, alive ? hurt : 0, alive ? 5 : 2.2, dt); life = first ? +alive : damp(life, +alive, 1.6, dt); mesh.scale.set(SIZE * (1 + life * (0.012 + 0.014 * pain) * Math.sin(s * (2.1 + 2.6 * pain))), SIZE, SIZE);
          for (let j = 0; j < nj; j++) bones[j].quaternion.copy(get(A, 0, j)); bones[hip].position.fromArray(hips, 0); for (const l of FRONT) for (let j = l + 1; j < l + 5; j++) bones[j].quaternion.slerp(get(C, m, j), 0.34 + (l === FRONT[0] ? 0.16 : 0) + pain * 0.3 * Math.sin(s * 6.3 + (l === FRONT[0] ? 0 : 2.4)));
          const kick = (a, k) => pain * k * Math.max(-0.4, Math.sin(s * 5.1 + a)) + life * 0.03 * Math.sin(s * 0.9 + a);
          tilt(FRONT[0] + 1, Z, -0.34 + pain * 0.16 * Math.sin(s * 6.3)); tilt(FRONT[1] + 1, Z, -0.06); tilt(HIND[0], X, -0.22 + kick(0, 0.42)); tilt(HIND[0], Z, -0.3 + pain * 0.14 * Math.sin(s * 5.1)); tilt(HIND[1], X, 0.2 + kick(2.2, 0.34)); tilt(HIND[1], Z, -0.05); for (const h of HIND) { tilt(h + 1, X, 0.3 + kick(h, 0.4)); tilt(h + 2, X, -0.22 - kick(h, 0.4)); }
          // the neck lies stretched out; in pain it comes up, and the head is thrown about
          const up1 = pain * (0.42 + 0.2 * Math.sin(s * 3.3) + 0.08 * Math.sin(s * 7.9)) + life * 0.035 * Math.max(0, Math.sin(s * 0.55)); tilt(6, X, 0.42); tilt(6, lift, up1 - 0.1); tilt(8, lift, up1 * 0.75 - 0.05); tilt(10, X, -0.2 - pain * 0.15 * Math.sin(s * 4.6)); tilt(10, lift, up1 * 0.35 - 0.06); tilt(44, Z, -0.5 + pain * 0.3 * Math.sin(s * 4)); tilt(44, X, 0.25); return life > 0.02 || pain > 0.02; }; })(),
      free() { mesh.skeleton.dispose(); } };
  } };
}
/** Turns a standing one onto its side: the middle of its trunk comes to rest over the middle of where it lies. */
export function topple(h) { h.mesh.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)); h.mesh.position.set(0, 0.265, 0).sub(new THREE.Vector3(0, 118, 42).multiplyScalar(SIZE).applyQuaternion(h.mesh.quaternion)); }
export const rear = wild => clamp(Math.sin(wild * 2.85)) * Math.min(1, wild * 1.4);
