// The dead with real bodies (Microsoft Rocketbox, MIT), starved and dressed in rags by tools/body. All of them share one picture; what is skin, cloth, ember or iron is told by aM, as in dead.js.
import { THREE, mat } from './gfx.js';
import { unpack } from './real.js';
import { WOUND } from './torn.js';

const AT = 'art/people/dead';
const had = new Map();
/** The picture they all share, and its relief: asked for once. The demons and the hounds use it too. */
export const pictures = small => { if (!had.has(small)) { const load = new THREE.TextureLoader(), pic = async (f, colour) => { const t = await load.loadAsync(`${AT}${f}${small ? '-s' : ''}.webp`); t.flipY = false; if (colour) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = small ? 2 : 4; return t; }; had.set(small, Promise.all([pic('', true), pic('-relief')]).then(([map, normalMap]) => ({ map, normalMap }))); } return had.get(small); };
/** The one material: skin with ribs and sores, rags, hair, embers, iron, nest. */
async function material(small) {
  const { map, normalMap } = await pictures(small);
  return mat({ vertexColors: true, map, normalMap, roughness: 0.8 }, { key: 'rot', uniforms: WOUND.uniforms(), vHead: 'attribute float aM; varying float vM; varying vec3 vR; varying float vK;' + WOUND.vHead, vPos: 'vK = floor(aM*.1 + .01); vM = aM - vK*10.; vR = position;' + WOUND.vPos, fHead: 'varying float vM; varying vec3 vR; varying float vK; float bR, bHot = 0., bH = 0.;' + WOUND.fHead,
    fColor: /* glsl */`{ float m = floor(vM + .5); vec3 c = diffuseColor.rgb; vec2 at = vec2(vK*.37, vK*.61) + vR.z*vec2(.9,.5); vec4 a = texture2D(uNoise, vR.xy*1.7 + vR.z*1.3 + at), b = texture2D(uNoise, vR.zy*5.3 + vR.x*4.1); float px = fwidth(vR.y) + fwidth(vR.x);
      if (m < .5) { float n = texture2D(uNoise, vR.xy*2.6 + vR.zx*1.9 + .37 + at).r, sore = smoothstep(.60, .68, n), rim = smoothstep(.55, .61, n)*(1. - sore), vein = smoothstep(.03, .0, abs(texture2D(uNoise, vR.xy*2.1 + vR.z).g - .5)); c *= .8 + .4*a.r; c = mix(c, vec3(.05,.035,.05), vein*.34); c *= 1. - rim*vec3(.25,.55,.5); c = mix(c, vec3(.12,.014,.010)*(.6 + .9*b.r), sore*.88); bR = mix(.66, .27, sore); bH = -sore*.0035 + b.r*.0012;
        float ax = abs(vR.x), rib = smoothstep(.185, .15, ax)*smoothstep(.012, .04, ax)*smoothstep(1.06, 1.12, vR.y - ax*.25)*smoothstep(1.385, 1.33, vR.y), w = sin((vR.y + ax*(vR.z > 0. ? -.42 : .3))*6.2832/.0335); bH += rib*w*.0021; c *= 1. - rim*0. - rib*.34*smoothstep(.1, -.9, w); }
      else if (m < 1.5) { float dirt = smoothstep(.7, .1, vR.y)*.5; c *= .82 + .36*a.r; c = mix(c, vec3(.045,.034,.022), dirt); c = mix(c, vec3(.075,.011,.007)*(.7 + .6*b.g), smoothstep(.6,.72,texture2D(uNoise, vR.xy*1.35 + .61 + at).r + (b.r - .5)*.12)*.8); bR = .95; bH = a.g*.004; }
      else if (m < 2.5) { bR = .6; } else if (m < 4.5) { bR = .3; } else if (m < 5.5) { bR = .08; }
      else if (m < 6.5 || m > 8.5) { c *= .5 + .9*a.r; float cr = 1. - smoothstep(.0, .028, abs(texture2D(uNoise, vR.xy*1.5 + vR.zx*1.2).g - .5)), hot = smoothstep(.48, .64, texture2D(uNoise, vR.xy*.9 + vR.z*.7 + uTime*.015).r)*(m > 8.5 ? .25 : 1.); bHot = cr*hot; bR = .85; bH = b.r*.005 - cr*.004; }
      else if (m < 7.5) { float ru = smoothstep(.4, .62, b.g); c = mix(c*(.7 + .5*a.r), vec3(.13,.05,.022), ru*.8); bR = mix(.38, .9, ru); bH = b.r*.002; }
      else { float ly = sin(vR.y*330. + a.r*40. + b.g*9.); c *= .35 + .75*a.g + .25*b.r + ly*.055; bR = .95; bH = b.r*.004 + ly*.0006; } ${WOUND.fColor} bH *= smoothstep(.012, .003, px); diffuseColor.rgb = c; }`,
    fRough: 'roughnessFactor = bR;', fNormal: '{ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float d = dot(sx, r1); vec3 g = sign(d)*(dFdx(bH)*r1 + dFdy(bH)*r2); normal = normalize(max(abs(d), 1e-9)*normal - g*1.); }',
    fGlow: 'if (vM > 4.5 && vM < 5.5) totalEmissiveRadiance += (vColor.b > .5 ? vec3(.16,.42,.38) : vec3(.95,.52,.14))*smoothstep(.12, .45, diffuseColor.g)*.95; totalEmissiveRadiance += vec3(1.9,.52,.07)*bHot*(.75 + .25*sin(uTime*2.3 + vR.y*5.));', fLight: '{ float rim = pow(1. - max(dot(normal, geometryViewDir), 0.), 3.); vec3 L = normalize((viewMatrix*vec4(uSun, 0.)).xyz); reflectedLight.indirectDiffuse += (diffuseColor.rgb*.7 + .012)*(uHorizon*.3 + uSunCol*max(0., dot(-geometryViewDir, L))*.9)*rim; }' });
}
/** Fills near[k] and far[k] for the eight looks and answers with their material. Fails when a file cannot be had; then the older bodies are made. */
export async function rotten(near, far, small) {
  const [M, ...files] = await Promise.all([material(small), ...near.map((_, k) => fetch(`${AT}${k}.bin`).then(r => { if (!r.ok) throw new Error(`${AT}${k}.bin ${r.status}`); return r.arrayBuffer(); }))]), made = files.map(b => { const g = new THREE.BufferGeometry(); let o = unpack(b, g, true); const L = [g.index]; while (o < b.byteLength) { const [n] = new Uint32Array(b, o, 1); L.push(new THREE.BufferAttribute(new Uint16Array(b, o + 4, n), 1)); o += 4 + Math.ceil(n / 2) * 4; } return [g, L]; }); // only when every file is good
  made.forEach(([g, L], k) => { for (const [to, i] of [[near[k], small ? 1 : 0], [far[k], 2]]) { for (const n in g.attributes) to.setAttribute(n, g.attributes[n]); to.setIndex(L[i]); } }); return M;
}
