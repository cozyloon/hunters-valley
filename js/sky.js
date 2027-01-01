// Sky dome, low sun, sky light and reflections for a dark, overcast evening. The sun's shadows follow whoever looks.
import { THREE, U, FOG, shader } from './gfx.js';
/** Dusk is the dark evening of the game. Day is hazy and pale, never cheerful. Rain has no sun to speak of, and everything shines. */
export const MOODS = {
  dusk: { zenith: 0x2a3138, horizon: 0x746b56, sun: 0xe2a876, power: 2.5, hemi: 1.0, ground: 0x2b251c, fog: 0x3a3c35, glow: 0x66492a, cloud: 0.8, mist: 0.0088, base: 0.4, fall: 0.10, el: 12, az: 209, night: 0.85, wet: 0, rain: 0 },
  day: { zenith: 0x5b7385, horizon: 0xaeb0a2, sun: 0xffdfae, power: 3.3, hemi: 1.75, ground: 0x4a4230, fog: 0x868b80, glow: 0x7d6a48, cloud: 0.62, mist: 0.0056, base: 0.4, fall: 0.07, el: 47, az: 222, night: 0.22, wet: 0, rain: 0 },
  rain: { zenith: 0x4c565b, horizon: 0x858c88, sun: 0xaab4b6, power: 0.7, hemi: 1.6, ground: 0x343430, fog: 0x5f6866, glow: 0x1c2022, cloud: 1.0, mist: 0.0118, base: 0.4, fall: 0.05, el: 58, az: 222, night: 0.5, wet: 1, rain: 1 },
};
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export function makeSky(scene, renderer, q) {
  const C = h => new THREE.Color(h), rad = Math.PI / 180;
  let M = MOODS.dusk;
  function dress() {
    U.uZenith.value.copy(C(M.zenith)); U.uHorizon.value.copy(C(M.horizon)); U.uSunCol.value.copy(C(M.sun)); U.uFog.value.copy(C(M.fog)); U.uHaze.value.copy(C(M.fog)).lerp(C(M.horizon), 0.30); U.uGlow.value.copy(C(M.glow)).multiplyScalar(0.8); U.uCloud.value = M.cloud; U.uFogK.value.set(M.mist, M.base, M.fall); U.uNight.value = M.night;
    U.uSun.value.set(Math.sin(M.az * rad) * Math.cos(M.el * rad), Math.sin(M.el * rad), Math.cos(M.az * rad) * Math.cos(M.el * rad)); U.uWet.value = M.wet; U.uRain.value = M.rain;
  }
  dress();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 40, 24), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position, 1.); gl_Position = p.xyww; }', /* glsl */`
    uniform vec3 uZenith, uHorizon, uSunCol; uniform float uTime, uCloud, uRain; uniform sampler2D uNoise; varying vec3 vD; ${FOG}
    void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.), s = max(dot(d, uSun), 0.); vec3 c = mix(uHorizon, uZenith, 1. - pow(1. - y, 3.)); c += uGlow*(pow(s, 5.)*.5 + pow(s, 40.)*.9) + (1. - uRain)*uSunCol*(smoothstep(.9988, .9998, s)*2.2 + pow(s, 600.)*.7);
      if (d.y > .005) { vec2 p = d.xz/(d.y + .16), w = uTime*vec2(.0014, .0008), b = p*.07 + w; float n = texture2D(uNoise, b).r*.60 + texture2D(uNoise, b*3.1 + w).g*.27 + texture2D(uNoise, b*8.).b*.13; vec2 l = normalize(uSun.xz)*.02; float n2 = texture2D(uNoise, b + l).r*.60 + texture2D(uNoise, b*3.1 + w + l*3.).g*.27 + .065; float cv = mix(.63, .28, uCloud), a = smoothstep(cv, cv + .2, n)*smoothstep(0., .16, d.y), lit = clamp(.5 + (n - n2)*4., 0., 1.); c = mix(c, mix(mix(uHorizon*.45, uZenith*.7, .5), mix(uHorizon, uSunCol, .4)*1.05, lit*.8)*(1. - smoothstep(cv, cv + .5, n)*.3) + uGlow*pow(s, 6.)*.8, a*.9); }
      c = mix(c, airlight(d), smoothstep(.26, .0, d.y)*.92); gl_FragColor = vec4(inSight(c), 1.);${END}`, {}, { side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 10; /* last, so that only the sky that is seen is painted */ scene.add(dome);
  const sun = new THREE.DirectionalLight(M.sun, M.power), hemi = new THREE.HemisphereLight(0xffffff, M.ground, M.hemi); sun.castShadow = true; scene.add(sun, sun.target, hemi); const tint = () => hemi.color.lerpColors(U.uZenith.value, U.uHorizon.value, 0.4).lerp(C(0xffffff), 0.25); tint();
  let R = q.reach, step = 0.05; const setShadow = Q => { R = Q.reach; const s = sun.shadow, c = s.camera; s.mapSize.set(Q.shadow, Q.shadow); if (s.map) { s.map.dispose(); s.map = null; } c.left = -R; c.right = R; c.top = R * 0.62; c.bottom = -R * 0.62; c.near = 5; c.far = 130; c.updateProjectionMatrix(); s.bias = -0.0005; s.normalBias = 0.05; s.radius = 1.4; step = R * 2 / Q.shadow; }; setShadow(q);
  const right = new THREE.Vector3(), up = new THREE.Vector3(), turn = () => { right.set(0, 1, 0).cross(U.uSun.value).normalize(); up.copy(U.uSun.value).cross(right); }, at = new THREE.Vector3(); turn();
  let pm = null, rt = null; const es = new THREE.Scene(), d2 = new THREE.Mesh(dome.geometry, dome.material); d2.frustumCulled = false; es.add(d2);
  function bake() { pm ||= new THREE.PMREMGenerator(renderer); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const o = pm.fromScene(es, 0, 0.1, 100, { size: 64 }); renderer.toneMapping = tm; if (rt) rt.dispose(); rt = o; scene.environment = o.texture; scene.environmentIntensity = 0.5; }
  /** Lightning over the valley. F: how bright, and from which side it comes; nothing when it is over. Its light throws shadows like the sun's, but from where the stroke is. */
  const cold = C(0xc9d8ff), from = new THREE.Vector3(); let lit = false; const over = [[U.uZenith, 'zenith', 1.5], [U.uHorizon, 'horizon', 1.25], [U.uFog, 'fog', 1.05]]; const pale = v => { if (v) U.uHaze.value.copy(C(M.fog)).lerp(C(M.horizon), 0.30).multiplyScalar(1 + v * 1.1).lerp(cold, v * 0.22); else U.uHaze.value.copy(C(M.fog)).lerp(C(M.horizon), 0.30); };
  function flash(F) {
    const v = F ? F.v : 0; if (v < 0.012) { if (!lit) return; lit = false; for (const [u, k] of over) u.value.copy(C(M[k])); pale(0); sun.color.set(M.sun); sun.intensity = M.power; hemi.intensity = M.hemi; tint(); return; }
    lit = true; pale(v); for (const [u, k, g] of over) u.value.copy(C(M[k])).multiplyScalar(1 + v * g).lerp(cold, v * 0.22); hemi.intensity = M.hemi * (1 + v * 1.5); hemi.color.lerp(cold, v * 0.5); sun.color.copy(C(M.sun)).lerp(cold, Math.min(1, v * 2)); sun.intensity = M.power + v * 5.5; if (v > 0.05) { from.set(F.x * 0.8, 0.62, F.z * 0.8).normalize(); sun.position.copy(sun.target.position).addScaledVector(from, 70); }
  }
  return { sun, flash, exposure: 1, bake, setShadow, restore() { pm = rt = null; bake(); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } },
    /** Another time of day, or other weather. */
    mood(k) { const N = MOODS[k] || MOODS.dusk; if (N === M) return false; M = N; dress(); tint(); turn(); sun.color.set(M.sun); sun.intensity = M.power; hemi.intensity = M.hemi; hemi.groundColor.set(M.ground); if (rt) bake(); return true; }, get now() { return Object.keys(MOODS).find(k => MOODS[k] === M); },
    /** Puts the shadows where they are needed: a little ahead of the viewer, in whole steps of the map so they do not crawl. */
    follow(x, z, yaw, y = 0) { at.set(x - Math.sin(yaw) * R * 0.5, y + 1, z - Math.cos(yaw) * R * 0.5); const a = Math.round(at.dot(right) / step) * step - at.dot(right), b = Math.round(at.dot(up) / step) * step - at.dot(up); at.addScaledVector(right, a).addScaledVector(up, b); sun.target.position.copy(at); sun.position.copy(at).addScaledVector(U.uSun.value, 70); } };
}
