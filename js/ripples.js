// Rings on the water where somebody wades: one for every step, drops where a foot goes in fast, and a wave where somebody jumps or falls into it. Only a picture: no rule knows of it, and nothing is made during play.
import { THREE, U, shader, FOG } from './gfx.js';
import { clamp } from './math.js';
const FAR = 34, DEEP = 1.55;
export function makeRipples(scene, level, q, fx) {
  if (level === undefined) return { step() {}, ring() {}, forget() {}, get count() { return 0; } };
  const n = q.hq ? 64 : 32, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]); const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(-99), 4), how = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); for (const a of [at, how]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', at); g.setAttribute('iH', how); g.instanceCount = n;
  // the same dark water as in js/place.js, seen on a surface that the ring bends: so it takes the light of the sky and of the lamps as the water round it does
  const m = shader('attribute vec4 iP; attribute vec2 iH; uniform float uTime; varying vec2 vU; varying float vT, vK, vS; varying vec3 vP; void main(){ vT = (uTime - iP.w)/iH.y; vK = iH.x; vS = .35 + .95*iH.y*.62; vU = position.xz*vS; vP = vec3(iP.x + vU.x, iP.y + .004, iP.z + vU.y); gl_Position = vT > 1. || vT < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix*viewMatrix*vec4(vP, 1.); }', `uniform sampler2D uNoise; uniform vec3 uZenith, uHorizon, uSunCol; uniform float uTime; uniform vec4 uLamp[6]; varying vec2 vU; varying float vT, vK, vS; varying vec3 vP; ${FOG} void main(){
    float r = length(vU), front = .07 + (vS - .25)*vT, wide = .07 + .15*vT, torn = .35 + 1.3*texture2D(uNoise, vP.xz*.55 + vK).g, w = r - front + (texture2D(uNoise, vP.xz*.5).r - .5)*.16, env = torn* exp(-w*w/(wide*wide))*smoothstep(vS, vS*.8, r)*(1. - vT)*(1. - vT)*vK, inner = exp(-pow(r - front*.45, 2.)/(wide*wide*.3))*pow(1. - vT, 3.)*vK*.6; float slope = env*cos(w*(46. - 20.*vT))*.62 + inner*cos((r - front*.45)*60.)*.5; if (env + inner < .012) discard;
    vec3 v = normalize(vP - cameraPosition); vec2 p = vP.xz, d = vU/max(r, .001); float t = uTime*.012; vec2 n = (texture2D(uNoise, p*.11 + vec2(t, t*.6)).rg + texture2D(uNoise, p*.37 - vec2(t*1.3, -t)).gb - 1.)*.16 + d*slope; vec3 N = normalize(vec3(n.x, 1., n.y)); float f = pow(1. - max(dot(-v, N), 0.), 4.)*.85 + .06; vec3 R = reflect(v, N), sky = mix(uHorizon, uZenith, 1. - pow(1. - max(R.y, 0.), 3.));
    vec3 c = mix(vec3(.010, .014, .010), mix(sky, airlight(R), .4)*.9, f) + uSunCol*pow(max(dot(R, uSun), 0.), 180.)*.5; for (int i = 0; i < 6; i++) { if (uLamp[i].w <= 0.) continue; vec3 l = uLamp[i].xyz - vP; float q = length(l); c += vec3(1., .62, .3)*uLamp[i].w*pow(max(dot(R, l/q), 0.), 60.)*.05/(1. + q*.12); } c += uHorizon*max(0., slope)*.10; gl_FragColor = vec4(withFog(c, vP), clamp((env + inner)*2.4, 0., .95));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, {}, { transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; scene.add(mesh); let i = 0, last = -99, count = 0; const was = new Map();
  /** k: how strong; life: how long it runs out, in seconds. */
  function ring(x, z, k = 1, life = 1.6) { i = (i + 1) % n; at.setXYZW(i, x, level, z, U.uTime.value); how.setXY(i, k, life); at.needsUpdate = how.needsUpdate = true; last = Math.max(last, U.uTime.value + life); mesh.visible = true; count++; }
  function drops(x, z, many, high, vx, vz) { for (let k = 0; k < many; k++) { const a = Math.random() * 6.283, v = 0.3 + Math.random() * 0.8 * high; fx.puff(x + Math.cos(a) * 0.08, level + 0.03, z + Math.sin(a) * 0.08, { k: 2, r: 0.005 + Math.random() * 0.009, life: 0.28 + 0.22 * high, c: [0.1, 0.115, 0.11], a: 0.7, vx: Math.cos(a) * v + vx * 0.25, vz: Math.sin(a) * v + vz * 0.25, vy: (0.7 + Math.random() * 1.1) * high, g: 9.8 }); } }
  return {
    ring, get count() { return count; }, forget() { was.clear(); at.array.fill(-99); at.needsUpdate = true; mesh.visible = false; },
    /** Once a frame, before the rest. */
    begin() { if (mesh.visible && U.uTime.value > last) mesh.visible = false; },
    /** Somebody at this place, their feet at y. big: how broad they are. down: they fell. */
    step(id, x, y, z, eye, dt, big = 1, down = false) {
      const deep = level - y, near = Math.abs(x - eye.x) < FAR && Math.abs(z - eye.z) < FAR; let w = was.get(id); if (!near) { if (w) was.delete(id); return; }
      if (!w) was.set(id, w = { x, y, z, in: false, gone: 0, foot: 1, rest: 1, down, vy: 0 }); const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d > 1.5 || dt <= 0) { w.x = x; w.y = y; w.z = z; return; } const v = d / dt; w.sp = (w.sp || 0) + (v - (w.sp || 0)) * Math.min(1, dt * 8); w.vy += ((y - w.y) / dt - w.vy) * Math.min(1, dt * 20); w.gone += d; w.rest -= dt;
      const wet = deep >= 0.03 && deep <= DEEP, ux = d > 1e-4 ? dx / d : 0, uz = d > 1e-4 ? dz / d : 0, fast = clamp(w.sp / 4.6);
      if (!wet) { w.in = false; w.x = x; w.y = y; w.z = z; w.down = down; return; }
      if (!w.in && w.vy < -2.6 || down && !w.down) { ring(x, z, 1.3 * big, 2.3); ring(x, z, 0.8 * big, 1.5); drops(x, z, q.hq ? 16 : 8, 1.5, 0, 0); w.gone = 0; w.vy = 0; }
      else if (w.gone > (deep > 0.75 ? 0.5 : 0.55 + 0.45 * fast) || !w.in && d > 0) { w.gone = 0; w.foot = -w.foot; const s = deep > 0.75 ? 0 : 0.1 * w.foot * big; ring(x - uz * s + ux * 0.12, z + ux * s + uz * 0.12, (0.78 + 0.35 * fast) * (0.7 + 0.3 * big), 1.75 + 0.3 * fast); if (fast > 0.3) drops(x - uz * s + ux * 0.2, z + ux * s + uz * 0.2, Math.round((q.hq ? 9 : 4) * fast), 0.6 + 0.8 * fast, ux * w.sp, uz * w.sp); w.rest = 1.2; }
      else if (w.rest < 0 && !down) { w.rest = 2.2 + Math.random() * 1.6; ring(x, z, 0.26 * big, 1.9); } // nobody stands quite still
      w.in = true; w.x = x; w.y = y; w.z = z; w.down = down;
    },
  };
}
