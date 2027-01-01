// Fog that lies on the land: thicker in the hollows, in slow banks, with the sun's rays between the trees and a glow round every lamp. Worked out on a small picture after the world is drawn, and laid over it in post.js.
// It hides no more than the flat sheets of mist did, so that nobody sees further than others by a choice of quality.
import { THREE, U, FOG } from './gfx.js';
/** ?haze=off: the sheets of mist as they were before. */
export const HAZE = typeof location === 'undefined' || !/[?&]haze=off/.test(location.search);
const N = 256;
/** How high the land is, as a picture: fog has to know where the ground lies. */
export function land(ground, half) {
  const d = new Uint16Array(N * N), to = THREE.DataUtils.toHalfFloat; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = to(ground(((i + 0.5) / N * 2 - 1) * half, ((j + 0.5) / N * 2 - 1) * half));
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** A lamp glows in the fog only for those who can see it: one of them is looked at in every picture, and the glow comes and goes softly. */
export function watch(space) {
  const know = new Map(); let n = 0; return (x, y, z, dt) => { const L = U.uLamp.value, S = U.uSeen.value, k = l => l.x * 7919 + l.z; n = (n + 1) % 6; for (let i = 0; i < 6; i++) { const l = L[i]; if (l.w <= 0) { S[i] = 0; continue; } let q = know.get(k(l)); if (!q || i === n) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz) || 1, open = d < 1 || !space.ray(x, y, z, dx / d, dy / d, dz / d, d - 0.35); if (!q) know.set(k(l), q = { v: open ? 1 : 0, to: 0, t: 0 }); q.to = open ? 1 : 0; } q.v += (q.to - q.v) * (1 - Math.exp(-5 * dt)); S[i] = q.v; } if (know.size > 60) know.clear(); };
}
/** dz: the depth of the picture. steps: how often the way to what is seen is looked at. */
export const hazeShader = ({ near, steps }) => ({
  uniforms: { dz: { value: null }, iv: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, uLand: U.uLand, uHalf: U.uHalf, uNoise: U.uNoise, uTime: U.uTime, uWet: U.uWet, uSunCol: U.uSunCol, uNight: U.uNight, uCloud: U.uCloud, uRoom: U.uRoom, uTop: U.uTop, uLamp: U.uLamp, uSeen: U.uSeen, uFog: U.uFog, uGlow: U.uGlow, uHaze: U.uHaze, uSun: U.uSun, uFogK: U.uFogK, uView: U.uView, uSight: U.uSight, uBank: U.uBank, uDrift: U.uDrift, sm: { value: null }, sv: { value: new THREE.Matrix4() }, rays: { value: 0 } },
  fragmentShader: /* glsl */`precision highp sampler2DShadow;
    uniform sampler2D dz, uLand, uNoise; uniform highp sampler2DShadow sm; uniform mat4 iv, sv; uniform vec3 eye, uSunCol; uniform float uHalf, uTime, uWet, uNight, uCloud, uTop[3], rays; uniform vec4 uRoom[3], uLamp[6]; uniform float uSeen[6]; varying vec2 u; ${FOG}
    float own(float z){ return z < ${near} ? z/${near} : z; }
    void main(){
      vec4 q = iv*vec4(u*2. - 1., own(texture2D(dz, u).r)*2. - 1., 1.); vec3 d = q.xyz/q.w - eye; float L = length(d); d /= L; float far = min(L, 64.);
      vec2 cell = mod(gl_FragCoord.xy, 2.); float j = (cell.x*2. + cell.y*3. - cell.x*cell.y*4. + .5)*.25; // four neighbours look at four different places, and post.js takes all four together
      float m = max(dot(d, uSun), 0.), T = 1., was = 0.; vec3 air = airlight(d)*1.04, sun = uSunCol*(.035 + .30*pow(m, 5.))*rays, c = vec3(0.);
      for (int i = 0; i < ${steps}; i++) {
        float f = (float(i) + j)/${steps}., s = far*f*f, ds = s - was; was = s; vec3 p = eye + d*s; float g = textureLod(uLand, p.xz/(uHalf*2.) + .5, 0.).r, h = p.y - g;
        vec2 w = p.xz + vec2(h*.9, -h*.6); float a = textureLod(uNoise, w*.011 + uTime*vec2(.0021, .0012), 1.).r, b = textureLod(uNoise, w*.043 - uTime*vec2(.0017, .0032), 1.).g, n = a*.64 + b*.36;
        float bank = smoothstep(.40, .68, n), top = .35 + 2.3*bank*smoothstep(7., .5, g), k = bank*exp(-max(h, 0.)/top*1.5)*smoothstep(1.2, 5., s), room = 0.;
        for (int r = 0; r < 3; r++) { vec2 e = uRoom[r].zw - abs(p.xz - uRoom[r].xy); room = max(room, smoothstep(-.3, .4, min(e.x, e.y))*step(p.y, uTop[r])); }
        float dens = k*(.062 + .024*uWet)*(1. - room), x = exp(-dens*ds), lit = 0.;
        if (rays > .01) { vec4 sp = sv*vec4(p, 1.); sp.xyz /= sp.w; vec3 e = abs(sp.xyz - .5); lit = max(e.x, max(e.y, e.z)) < .49 ? texture(sm, vec3(sp.xy, sp.z - .001)) : .55; }
        c += T*((1. - x)*(air + sun*2.*lit) + sun*lit*ds*(.010 + dens*.3)); T *= x;
      }
      T = max(T, .5); // never a wall
      vec3 glow = vec3(0.); for (int i = 0; i < 6; i++) { if (uLamp[i].w*uSeen[i] <= 0.) continue; vec3 o = uLamp[i].xyz - eye; float t = dot(o, d), e = sqrt(max(dot(o, o) - t*t, .02)); glow += vec3(1., .60, .27)*uLamp[i].w*uSeen[i]*(atan((L - t)/e) + atan(t/e))/e*exp(-t*.02)*smoothstep(3.2, .1, e)*smoothstep(-.5, 5., length(o)); } c += glow*.0011*(.35 + uNight);
      gl_FragColor = vec4(inSight(min(c, vec3(6.)))*(1. - uSight*.75), mix(T, 1., uSight*.8));
    }` });
