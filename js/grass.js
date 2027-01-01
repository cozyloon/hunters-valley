// The grass. It covers half of the picture, many blades deep, so its light is worked out once per corner of a blade and not once per dot.
// The light is the same as that of mat() in gfx.js: sun with shadow, sky, rooms, lamps, flashes and fog.
import { THREE, U, FOG } from './gfx.js';

/** rooted: plants already joined into one mesh. Where each stands is kept in place of its normals, and its tint in its colours. */
export function grassMat(map, far, rooted = false) {
  const m = new THREE.ShaderMaterial({
    lights: true, side: THREE.DoubleSide, alphaToCoverage: true, vertexColors: rooted, defines: rooted ? { ROOTED: 1 } : {},
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...U, map: { value: map }, uFar: far },
    vertexShader: /* glsl */`
      #include <common>
      attribute float aSway; uniform float uWet; uniform float uTime, uFar, uNight, uTop[3]; uniform vec4 uRoom[3], uLamp[6], uPop, uArc; uniform vec3 uPopCol, uSunCol, uZenith, uHorizon; uniform sampler2D uNoise;
      struct DirectionalLight { vec3 direction; vec3 color; }; uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
      struct HemisphereLight { vec3 direction; vec3 skyColor; vec3 groundColor; }; uniform HemisphereLight hemisphereLights[NUM_HEMI_LIGHTS];
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      uniform highp sampler2DShadow directionalShadowMap[NUM_DIR_LIGHT_SHADOWS]; uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS];
      #endif
      varying vec2 vUv; varying vec3 vUp, vDown; varying vec4 vFog;
      ${FOG}
      void main(){
        vUv = uv; 
        #ifdef ROOTED
        mat4 im = mat4(1.); vec3 at = normal;
        #else
        mat4 im = instanceMatrix; vec3 at = vec3(0.);
        #endif
        vec4 ip = modelMatrix*im*vec4(at, 1.); float gd = distance(ip.xz, cameraPosition.xz), big = smoothstep(uFar, uFar*.72, gd);
        if (big <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
        vec3 p = at + (position - at)*big; float sw = aSway*(sin(uTime*1.3 + ip.x*.8 + ip.z*.5)*.5 + sin(uTime*3.1 + ip.x*3.)*.2); p.x += sw*.10; p.z += sw*.06;
        vec4 w = modelMatrix*im*vec4(p, 1.); gl_Position = projectionMatrix*viewMatrix*w;
        float open = 1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        vec4 s = directionalShadowMatrix[0]*vec4(w.xyz + vec3(0., .05, 0.), 1.); s.xyz /= s.w; if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && s.z < 1.) open = texture(directionalShadowMap[0], vec3(s.xy, s.z - .0005));
        #endif
        vec3 sun = directionalLights[0].color*max(uSun.y, 0.)*open*RECIPROCAL_PI, up = hemisphereLights[0].skyColor*RECIPROCAL_PI + mix(uZenith, uHorizon, .35)*.5, down = hemisphereLights[0].groundColor*RECIPROCAL_PI + uFog*.55;
        for (int i = 0; i < 3; i++) { vec2 e = uRoom[i].zw - abs(w.xz - uRoom[i].xy); float k = 1. - smoothstep(-.02, .5, min(e.x, e.y))*step(w.y, uTop[i])*.72; up *= k; down *= k; }
        vec3 same = vec3(0.), high = vec3(0.);
        if (uPop.w > .002) { vec3 l = uPop.xyz - w.xyz; float d2 = dot(l, l); if (d2 < 300.) { vec3 c = uPopCol*uPop.w/(3. + d2*.8); same += c*.2; high += c*.8*l.y/sqrt(d2 + .01); } }
        if (uArc.w > .002) { vec3 l = uArc.xyz - w.xyz; float d2 = dot(l, l); if (d2 < 120.) { float k = 1. - d2/120.; vec3 c = vec3(.22, .55, 1.6)*uArc.w*k*k/(.6 + d2); same += c*.2; high += c*.8*l.y/sqrt(d2 + .01); } }
        if (uNight > .01) for (int i = 0; i < 6; i++) { if (uLamp[i].w <= 0.) continue; vec3 l = uLamp[i].xyz - w.xyz; float d2 = dot(l, l); if (d2 > 576.) continue; float k = 1. - d2/576.; vec3 c = vec3(1., .69, .38)*uLamp[i].w*k*k/(6. + d2)*.32; same += c*.15; high += c*.85*l.y/sqrt(d2 + .01); }
        vec3 eye = normalize(w.xyz - cameraPosition); same += uSunCol*pow(max(dot(eye, uSun), 0.), 3.)*aSway*.5;
        float tone = mix(.42, 1.12, aSway)*(.75 + .5*texture2D(uNoise, w.xz*.09).g)*(1. - uWet*.34);
        vec3 tint = vec3(tone);
        #ifdef ROOTED
        tint *= color;
        #endif
        vUp = (up + sun + same + max(high, 0.))*tint; vDown = (down + same + max(-high, 0.))*tint; vFog = vec4(fogLight(w.xyz), clamp(fogAmount(w.xyz), 0., 1.));
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map; varying vec2 vUv; varying vec3 vUp, vDown; varying vec4 vFog; uniform float uSight;
      void main(){
        vec4 t = texture2D(map, vUv);
        #ifdef ALPHA_TO_COVERAGE
        t.a = smoothstep(.4, .4 + fwidth(t.a), t.a); if (t.a <= 0.) discard;
        #else
        if (t.a < .4) discard;
        #endif
        vec3 c = mix(t.rgb*(gl_FrontFacing ? vUp : vDown), vFog.rgb, vFog.a); c = mix(c, dot(c, vec3(.3, .6, .1))*vec3(.42, .52, .66), uSight*.94); gl_FragColor = vec4(c, t.a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
}
