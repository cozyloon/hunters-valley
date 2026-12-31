// The life in a trace: lamp flames, smoke and ash that turn slowly above it, and a glow on the ground. While somebody searches it, everything is drawn inwards.
// It burns red while hunters of two teams are near it. What has been searched keeps a burnt hole. Only the nearest few are drawn, in one call each.
import { THREE, shader } from './gfx.js';
import { rng } from './math.js';
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', FAR = 45, MANY = 3;
const VERT = `attribute vec4 iS; attribute float iK; uniform float uT, uHot, uPull, uGone; varying vec2 vU; varying vec4 vS; varying float vK, vA;
void main(){ vU = position.xy; vS = iS; vK = iK; vA = 1.; vec3 p = vec3(0.); vec2 q = position.xy; float t = fract(iS.x + uT*(.10 + .10*iS.y)), live = 1. - uGone, a;
  vec3 R = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(0., 1., 0.), C = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  if (iK < .5) { a = iS.z*6.283 + uT*.55 + t*4.2; float r = mix(.46, .10 + .22*iS.w, sqrt(t))*(1. - .72*uPull) + uGone*.7*iS.w; p = vec3(cos(a)*r, .08 + t*(1.35 + .5*iS.w)*(1. - .55*uPull) + uGone*1.1, sin(a)*r); float s = mix(.07, .30, t)*(.8 + .5*iS.y); vA = sin(t*3.1416)*live; float w = iS.w*6.283 + uT*.4; q = mat2(cos(w), -sin(w), sin(w), cos(w))*q; p += (R*q.x + C*q.y)*s; }
  else if (iK < 1.5) { t = fract(iS.x + uT*(.22 + .25*iS.y)); a = iS.z*6.283 + uT*(.8 + iS.w) + t*3.; float r = mix(.50, .16 + .3*iS.w, t)*(1. - .7*uPull) + uGone*iS.y*1.2; p = vec3(cos(a)*r, .05 + t*1.5 + uGone*1.6*iS.w, sin(a)*r); vA = smoothstep(0., .1, t)*(1. - t)*live; p += (R*q.x + C*q.y)*(.006 + .006*iS.w)*(1. + .5*uHot); }
  else if (iK < 2.5) { a = iS.z*6.283 + uT*(.35 + .4*iS.w) + t*2.; float r = mix(.42, .62, t)*(1. - .6*uPull); p = vec3(cos(a)*r, .04 + t*1.15, sin(a)*r); float w = uT*(1.5 + 2.*iS.y) + iS.w*6.283, f = .35 + .65*abs(sin(w*1.3)); vA = smoothstep(0., .12, t)*smoothstep(1., .7, t)*live; q = mat2(cos(w), -sin(w), sin(w), cos(w))*vec2(q.x, q.y*f); p += (R*q.x + C*q.y)*(.010 + .012*iS.y); }
  else if (iK < 3.5) { float f = .86 + .14*sin(uT*17. + iS.x*40.) + .10*sin(uT*31. + iS.y*50.), b = sin(uT*5. + iS.x*30.)*.008; p = vec3(iS.z, .034, iS.w); float h = (.052 + .03*uHot)*f*(1. - .4*uPull)*live, y = q.y*.5 + .5; p += R*(q.x*.022*(1. + .3*uHot) + b*y*y) + Y*y*h*2.; p -= vec3(iS.z, 0., iS.w)*y*.22*uPull; vA = live; }
  else { float s = iK < 4.5 ? 1.25 : .34; p = vec3(q.x*s, iK < 4.5 ? .022 : .026, q.y*s); if (iK < 4.5) vA = live; }
  gl_Position = projectionMatrix*viewMatrix*(modelMatrix*vec4(p, 1.)); }`;
const FRAG = `uniform sampler2D uNoise; uniform float uT, uHot, uHole, uCool, uLight; varying vec2 vU; varying vec4 vS; varying float vK, vA;
void main(){ float r = length(vU), k; vec3 c = vec3(0.); float a = 0.;
  if (vK < .5) { float n = texture2D(uNoise, vU*.22 + vS.xy*3. + uT*.012).r*texture2D(uNoise, vU*.5 - vS.zw*2. - uT*.02).g*2.4; k = smoothstep(1., .1, r)*n*vA; a = k*mix(.34, .42, uHot); c = mix(vec3(.30, .34, .38)*uLight, vec3(.30, .014, .007)*(.45 + .9*n), uHot)*a; c += mix(vec3(.004, .007, .010), vec3(.045, .002, .001), uHot)*k; }
  else if (vK < 1.5) { k = smoothstep(1., .0, r)*vA*(.6 + .4*sin(uT*23. + vS.x*60.)); c = mix(vec3(4.6, 1.7, .40), vec3(5.4, .30, .08), uHot)*k; }
  else if (vK < 2.5) { a = step(r, .92 - .35*texture2D(uNoise, vU*.3 + vS.xy).r)*vA*.9; c = mix(vec3(.030, .027, .024), vec3(.10, .008, .004), uHot)*a; }
  else if (vK < 3.5) { float y = vU.y*.5 + .5, w = sqrt(max(0., y))*(1. - y)*2.3; k = smoothstep(w, w*.25, abs(vU.x))*smoothstep(0., .08, y)*vA; c = mix(mix(vec3(3.8, 2.3, .85), vec3(3.2, .95, .16), y), mix(vec3(4.2, .75, .22), vec3(3., .10, .03), y), uHot)*k; a = k*.35; }
  else if (vK < 4.5) { float an = atan(vU.y, vU.x), n = texture2D(uNoise, vU*.45 + vec2(uT*.015, -uT*.011)).r, m = texture2D(uNoise, vec2(cos(an), sin(an))*(.5 - uT*.004) + r*.5 - uT*.03).g; k = pow(max(0., 1. - r), 1.7)*(.35 + 1.3*n*m)*vA; c = mix(vec3(.16, .075, .022), vec3(.50, .020, .008)*(.8 + .2*sin(uT*4.2)), uHot)*k; }
  else { float e = .60 + .42*(texture2D(uNoise, vU*.42 + .3).r - .5) + .16*(texture2D(uNoise, vU*1.3).g - .5), d = r - e; a = smoothstep(.10, -.03, d)*uHole; c = vec3(.004, .0035, .003)*a; c += vec3(3.4, .75, .10)*smoothstep(.10, .0, abs(d))*texture2D(uNoise, vU*1.1 + uT*.01).r*uCool*uHole; }
  if (a < .003 && max(c.r, c.b) < .002) discard; gl_FragColor = vec4(c, a);${END}`;
export function makeTraces(scene) {
  const r = rng(77), S = [], K = [], add = (k, n, f) => { for (let i = 0; i < n; i++) { S.push(...(f ? f(i) : [r(), r(), r(), r()])); K.push(k); } };
  add(4, 1); add(5, 1); add(0, 34); add(2, 16); add(3, 7, i => [r(), r(), Math.cos(i / 7 * 6.283) * 0.48, Math.sin(i / 7 * 6.283) * 0.48]); add(1, 26);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(S), 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(new Float32Array(K), 1)); g.instanceCount = K.length; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.6);
  const N = ['uT', 'uHot', 'uPull', 'uGone', 'uHole', 'uCool', 'uLight'], M = shader(VERT, FRAG, Object.fromEntries(N.map(k => [k, { value: 0 }])), { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  let L = []; const pool = Array.from({ length: MANY }, () => { const o = new THREE.Mesh(g, M); o.visible = false; o.renderOrder = 3; o.onBeforeRender = () => { const v = o.userData.v; if (!v) return; for (const k of N) M.uniforms[k].value = v[k]; M.uniformsNeedUpdate = true; }; scene.add(o); return o; });
  const go = (v, to, s) => v + Math.max(-s, Math.min(s, to - v));
  return { material: M, geometry: g,
    reset(H) { L = H.clues.map(c => ({ c, was: c.done, uT: c.id * 7.3, uHot: 0, uPull: 0, uGone: c.done ? 1 : 0, uHole: c.done ? 1 : 0, uCool: 0, uLight: 1 })); for (const o of pool) { o.visible = false; o.userData.v = null; } },
    /** hot: the traces that burn red. holes: those that others have searched. busy: the one being searched, and how far. light: how bright the day is. */
    update(dt, x, z, hot, holes, busy, light) {
      let n = 0; for (const v of L) v.far = Math.hypot(v.c.x - x, v.c.z - z); for (const v of L.filter(v => v.far < FAR).sort((a, b) => a.far - b.far).slice(0, MANY)) {
        const c = v.c, on = hot.includes(c.id) && !c.done, pull = !c.done && busy && busy.id === c.id ? busy.k : 0; v.uHot = go(v.uHot, on ? 1 : 0, dt * (on ? 2.2 : 0.7)); v.uPull = go(v.uPull, pull, dt * 2.5); v.uT += dt * (1 + v.uPull * 2.4 + v.uHot * 0.9); v.uLight = light;
        const open = c.done || holes.includes(c.id); if (open && !v.open) v.uCool = v.uHole ? 0 : 1; v.open = open; v.uHole = go(v.uHole, open ? 1 : 0, dt * 1.4); v.uCool = Math.max(0, v.uCool - dt * 0.09); v.uGone = go(v.uGone, c.done ? 1 : 0, dt * 0.75);
        const o = pool[n++]; o.userData.v = v; o.position.set(c.x, c.y, c.z); o.visible = true; }
      for (; n < MANY; n++) pool[n].visible = false;
    },
    /** Whether the flames of this trace are drawn here, so that the simple ones can rest. */
    drawn: c => pool.some(o => o.visible && o.userData.v.c === c),
    get list() { return L; } };
}
