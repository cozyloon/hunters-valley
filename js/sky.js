// Sky dome, low sun, sky light and reflections for a dark, overcast evening. The sun's shadows follow whoever looks.
import { THREE, U, FOG, shader } from './gfx.js';
const M = { zenith: 0x2a3138, horizon: 0x746b56, sun: 0xe2a876, power: 2.5, hemi: 1.0, ground: 0x2b251c, fog: 0x3a3c35, glow: 0x66492a, cloud: 0.8, mist: 0.0088, base: 0.4, fall: 0.10, el: 12, az: 209, exposure: 1.0, night: 0.85 };
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
export function makeSky(scene, renderer, q) {
  const C = h => new THREE.Color(h), rad = Math.PI / 180;
  U.uZenith.value.copy(C(M.zenith)); U.uHorizon.value.copy(C(M.horizon)); U.uSunCol.value.copy(C(M.sun)); U.uFog.value.copy(C(M.fog)); U.uGlow.value.copy(C(M.glow)).multiplyScalar(0.8); U.uCloud.value = M.cloud; U.uFogK.value.set(M.mist, M.base, M.fall); U.uNight.value = M.night;
  U.uSun.value.set(Math.sin(M.az * rad) * Math.cos(M.el * rad), Math.sin(M.el * rad), Math.cos(M.az * rad) * Math.cos(M.el * rad));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 40, 24), shader('varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position, 1.); gl_Position = p.xyww; }', /* glsl */`
    uniform vec3 uZenith, uHorizon, uSunCol; uniform float uTime, uCloud; uniform sampler2D uNoise; varying vec3 vD; ${FOG}
    void main(){ vec3 d = normalize(vD); float y = max(d.y, 0.), s = max(dot(d, uSun), 0.); vec3 c = mix(uHorizon, uZenith, 1. - pow(1. - y, 3.)); c += uGlow*(pow(s, 5.)*.5 + pow(s, 40.)*.9) + uSunCol*(smoothstep(.9988, .9998, s)*2.2 + pow(s, 600.)*.7);
      if (d.y > .005) { vec2 p = d.xz/(d.y + .16), w = uTime*vec2(.0014, .0008), b = p*.07 + w; float n = texture2D(uNoise, b).r*.60 + texture2D(uNoise, b*3.1 + w).g*.27 + texture2D(uNoise, b*8.).b*.13; vec2 l = normalize(uSun.xz)*.02; float n2 = texture2D(uNoise, b + l).r*.60 + texture2D(uNoise, b*3.1 + w + l*3.).g*.27 + .065; float cv = mix(.63, .28, uCloud), a = smoothstep(cv, cv + .2, n)*smoothstep(0., .16, d.y), lit = clamp(.5 + (n - n2)*4., 0., 1.); c = mix(c, mix(mix(uHorizon*.45, uZenith*.7, .5), mix(uHorizon, uSunCol, .4)*1.05, lit*.8)*(1. - smoothstep(cv, cv + .5, n)*.3) + uGlow*pow(s, 6.)*.8, a*.9); }
      c = mix(c, airlight(d), smoothstep(.26, .0, d.y)*.92); gl_FragColor = vec4(inSight(c), 1.);${END}`, {}, { side: THREE.BackSide, depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const sun = new THREE.DirectionalLight(M.sun, M.power), hemi = new THREE.HemisphereLight(0xffffff, M.ground, M.hemi); sun.castShadow = true; scene.add(sun, sun.target, hemi); hemi.color.lerpColors(U.uZenith.value, U.uHorizon.value, 0.4).lerp(C(0xffffff), 0.25);
  let R = q.reach, step = 0.05; const setShadow = Q => { R = Q.reach; const s = sun.shadow, c = s.camera; s.mapSize.set(Q.shadow, Q.shadow); if (s.map) { s.map.dispose(); s.map = null; } c.left = -R; c.right = R; c.top = R * 0.62; c.bottom = -R * 0.62; c.near = 5; c.far = 130; c.updateProjectionMatrix(); s.bias = -0.0005; s.normalBias = 0.05; s.radius = 1.4; step = R * 2 / Q.shadow; }; setShadow(q);
  const right = new THREE.Vector3(0, 1, 0).cross(U.uSun.value).normalize(), up = U.uSun.value.clone().cross(right), at = new THREE.Vector3();
  let pm = null, rt = null; const es = new THREE.Scene(), d2 = new THREE.Mesh(dome.geometry, dome.material); d2.frustumCulled = false; es.add(d2);
  function bake() { pm ||= new THREE.PMREMGenerator(renderer); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const o = pm.fromScene(es, 0, 0.1, 100, { size: 64 }); renderer.toneMapping = tm; if (rt) rt.dispose(); rt = o; scene.environment = o.texture; scene.environmentIntensity = 0.5; }
  return { sun, exposure: M.exposure, bake, setShadow, restore() { pm = rt = null; bake(); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } },
    /** Puts the shadows where they are needed: a little ahead of the viewer, in whole steps of the map so they do not crawl. */
    follow(x, z, yaw, y = 0) { at.set(x - Math.sin(yaw) * R * 0.5, y + 1, z - Math.cos(yaw) * R * 0.5); const a = Math.round(at.dot(right) / step) * step - at.dot(right), b = Math.round(at.dot(up) / step) * step - at.dot(up); at.addScaledVector(right, a).addScaledVector(up, b); sun.target.position.copy(at); sun.position.copy(at).addScaledVector(U.uSun.value, 70); } };
}
