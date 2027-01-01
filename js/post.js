// Post-processing chain: ambient occlusion, bloom, sun shafts, depth of field, tone curve and colour grade.
import { THREE, U } from './gfx.js';
import { HAZE, hazeShader } from './haze.js';
/** The share of the depth that the hunter's own hands and gun are drawn in (hands.js). Only they can be nearer than this; where the depth is read, it is taken back to what it was. */
export const NEARER = 0.8; const TRUE = `float own(float z){ return z < ${NEARER} ? z/${NEARER} : z; } `;

export function makePost(renderer, q) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const quad = new THREE.Mesh(tri), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const V = 'varying vec2 u; void main(){ u = position.xy*.5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', un = v => ({ value: v }), v2 = () => new THREE.Vector2();
  const M = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  const main = T({ depthBuffer: true, samples: q.msaa }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const half = [T(), T()], qtr = [T(), T()], tiny = [T(), T()], ray = [T(), T()], occ = [T(), T()];
  const LIN = 'uniform vec2 nf; float zl(float z){ return nf.x*nf.y/(nf.y - z*(nf.y - nf.x)); }', nf = un(v2());
  const down = M('uniform sampler2D a; uniform vec2 px; uniform float cut; varying vec2 u; void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1. : 1., i < 2 ? -1. : 1.); vec3 s = min(texture2D(a, u + o*px).rgb, vec3(20.)); float k = 1./(1. + max(s.r, max(s.g, s.b))*.35); c += s*k; w += k; } c /= w; if (cut > 0.) { float l = max(c.r, max(c.g, c.b)), s = clamp(l - cut + .4, 0., .8); c *= max(s*s/1.6, l - cut)/max(l, 1e-4); } gl_FragColor = vec4(c, 1.); }', { a: un(null), px: un(v2()), cut: un(0) });
  const blur = M('uniform sampler2D a; uniform vec2 d; varying vec2 u; void main(){ vec4 c = texture2D(a, u)*.2270; c += (texture2D(a, u + d*1.3846) + texture2D(a, u - d*1.3846))*.3162; c += (texture2D(a, u + d*3.2308) + texture2D(a, u - d*3.2308))*.0703; gl_FragColor = c; }', { a: un(null), d: un(v2()) });
  const shafts = M(`uniform sampler2D a, dz; uniform vec2 sun; uniform float pw; varying vec2 u; float r1(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); } void main(){ vec2 st = (sun - u)/24., p = u + st*r1(gl_FragCoord.xy); vec3 c = vec3(0.); float w = 1.; for (int i = 0; i < 24; i++) { float open = step(.99995, texture2D(dz, p).r); c += min(texture2D(a, p).rgb, vec3(5.))*open*w; w *= .955; p += st; } gl_FragColor = vec4(c*pw/24., 1.); }`, { a: un(half[0].texture), dz: un(main.depthTexture), sun: un(v2()), pw: un(0) });
  const ao = M(/* glsl */`uniform sampler2D dz; uniform mat4 ip; uniform vec2 px; uniform float sc; varying vec2 u; ${TRUE}vec3 P(vec2 q){ vec4 v = ip*vec4(q*2. - 1., own(texture2D(dz, q).r)*2. - 1., 1.); return v.xyz/v.w; } float r1(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
    void main(){ float z = texture2D(dz, u).r; if (z > .99995) { gl_FragColor = vec4(1.); return; } vec3 p = P(u), dx1 = P(u + vec2(px.x,0.)) - p, dx2 = p - P(u - vec2(px.x,0.)), dy1 = P(u + vec2(0.,px.y)) - p, dy2 = p - P(u - vec2(0.,px.y)); vec3 n = normalize(cross(abs(dx1.z) < abs(dx2.z) ? dx1 : dx2, abs(dy1.z) < abs(dy2.z) ? dy1 : dy2));
      float R = .75, rad = clamp(sc*R/-p.z, 3.*px.y, .16), an = r1(gl_FragCoord.xy)*6.2832, o = 0.; for (int i = 0; i < 12; i++) { float f = (float(i) + .5)/12., th = an + float(i)*2.39996; vec3 d = P(u + vec2(cos(th)*px.x/px.y, sin(th))*rad*sqrt(f)) - p; float l = dot(d, d); o += max(dot(d, n) - .025 + p.z*.0012, 0.)/(l + .02)*smoothstep(R*R*1.6, 0., l); } gl_FragColor = vec4(vec3(clamp(1. - o*.12*R*2.2, 0., 1.)), 1.); }`, { dz: un(main.depthTexture), ip: un(new THREE.Matrix4()), px: un(v2()), sc: un(1) });
  const hs = HAZE ? hazeShader({ steps: q.ao ? 7 : 5 }) : null;
  const C = { ...hs?.uniforms, a: un(main.texture), h: un(half[0].texture), b1: un(qtr[0].texture), b2: un(tiny[0].texture), ry: un(ray[0].texture), oc: un(occ[0].texture), dz: un(main.depthTexture), nf, asp: un(1), exposure: un(1), focus: un(5), dof: un(0), useAo: un(0), warm: un(0), cool: un(0), fade: un(0), hurt: un(0), burn: un(0), sick: un(0), speed: un(0), time: U.uTime };
  const comp = M(/* glsl */`uniform sampler2D a, h, b1, b2, ry, oc, dz; uniform float asp, exposure, focus, dof, useAo, warm, cool, hurt, burn, sick, time, speed; varying vec2 u; ${LIN} ${TRUE} ${hs ? hs.head : ''}
    float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hs(i), hs(i + vec2(1.,0.)), f.x), mix(hs(i + vec2(0.,1.)), hs(i + 1.), f.x), f.y); }
    vec3 curve(vec3 x){ x *= .98; vec3 A = x*(x*2.43 + .02) , B = x*(x*2.35 + .60) + .14; return clamp(A/B*1.02, 0., 1.); }
    void main(){ float L = zl(own(texture2D(dz, u).r)); vec2 cc = u - .5; float rr = dot(cc, cc);
      vec2 ca = cc*rr*(.006 + speed*.012); vec3 col = vec3(texture2D(a, u - ca).r, texture2D(a, u).g, texture2D(a, u + ca).b);
      float coc = clamp((L - focus)/(focus*9.) - .28, 0., .72)*dof + clamp((focus*.42 - L)/(focus*.42), 0., 1.)*dof; coc += speed*smoothstep(.10, .34, rr)*.55; coc += sick*(.15 + .09*sin(time*1.7) + smoothstep(.04, .34, rr)*.4); coc = clamp(coc, 0., 1.); col = mix(col, texture2D(h, u).rgb, coc);
      if (useAo > .5) col *= mix(1., max(.38, sqrt(texture2D(oc, u).r)), smoothstep(110., 40., L)*(1. - coc*.7));
      ${hs ? 'vec4 fm = mist(u, own(texture2D(dz, u).r)); col = col*fm.a + fm.rgb;' : ''}
      col += texture2D(b1, u).rgb*.34 + texture2D(b2, u).rgb*.40 + texture2D(ry, u).rgb; col *= exposure; col = curve(col);
      float l = dot(col, vec3(.2126,.7152,.0722)); vec3 sh = vec3(.95,1.0,1.01), hi = vec3(1.05,1.0,.90); col *= mix(sh, hi, smoothstep(.04,.62,l)); col = mix(vec3(l), col, .74 + warm*.05 - cool*.20); col *= mix(vec3(1.), vec3(.93,1.,1.05), cool);
      float v = smoothstep(.95, .22, length(cc*vec2(min(asp,1.6),1.))); col *= mix(.38, 1., v); col = mix(col, vec3(.30,.05,.02)*(l + .15), hurt*(1. - v*.7)); if (sick > .003) { col = mix(col, vec3(.30,.44,.13)*(l*1.25 + .03), sick*(.26 + .45*(1. - v))); col *= 1. - sick*.12*(1. + sin(time*2.6)); } if (burn > .003) { /* the sight of the demon burns at its edges: hunters are near */ vec2 b = abs(cc)*2.; vec2 q = cc*vec2(asp,1.), q1 = mat2(.80,.60,-.60,.80)*vec2(q.x, q.y*.62), q2 = mat2(.92,-.39,.39,.92)*vec2(q.x, q.y*.6), q3 = mat2(.64,-.77,.77,.64)*q; /* turned, so that no squares show */ float e = max(b.x, b.y), n = ns(q1*10. - vec2(.60,.80)*time*1.2)*.46 + ns(q2*24. - vec2(-.39,.92)*time*2.6)*.36 + ns(q3*48. - vec2(-.77,.64)*time*4.)*.18, f = smoothstep(.86, 1.24, e + (n - .5)*.36 + length(cc)*.10)*burn; f *= .86 + .14*sin(time*7.); col = mix(col, vec3(.10,.02,.0), clamp(f*.9, 0., 1.)); col += vec3(.85,.15,.012)*f*(.25 + n) + vec3(1.1,.48,.09)*f*f*smoothstep(.42,.72,n); } col = pow(max(col, 0.), vec3(1./2.2));
      gl_FragColor = vec4(col, l); }`, C);
  // Smooths edges by looking at brightness: far cheaper than drawing everything several times. The film grain and the fade come after it.
  const edge = M(/* glsl */`uniform sampler2D a; uniform vec2 px; uniform float time, fade; varying vec2 u; float Y(vec2 p){ return dot(texture2D(a, p).rgb, vec3(.299,.587,.114)); }
    void main(){ vec3 m = texture2D(a, u).rgb; float M = dot(m, vec3(.299,.587,.114)), A = Y(u + vec2(-.5,-.5)*px), B = Y(u + vec2(.5,-.5)*px), C = Y(u + vec2(-.5,.5)*px), D = Y(u + vec2(.5,.5)*px), lo = min(M, min(min(A,B), min(C,D))), hi = max(M, max(max(A,B), max(C,D))); vec3 c = m;
      if (hi - lo > max(.022, hi*.11)) { vec2 d = vec2(C + D - A - B, A + C - B - D); d = clamp(d/(min(abs(d.x), abs(d.y)) + max((A + B + C + D)*.03125, .0078)), -6., 6.)*px; vec3 p = .5*(texture2D(a, u - d*.1667).rgb + texture2D(a, u + d*.1667).rgb), q = p*.5 + .25*(texture2D(a, u - d*.5).rgb + texture2D(a, u + d*.5).rgb); float y = dot(q, vec3(.299,.587,.114)); c = y < lo || y > hi ? p : q; }
      float l = dot(c, vec3(.2126,.7152,.0722)); c += (fract(sin(dot(gl_FragCoord.xy + fract(time)*61., vec2(12.9898,78.233)))*43758.5453) - .5)*.022*(1. - l*.6); gl_FragColor = vec4(c*(1. - fade), 1.); }`, { a: un(null), px: un(v2()), time: U.uTime, fade: C.fade });
  const flat = T({ type: THREE.UnsignedByteType }); edge.uniforms.a.value = flat.texture;
  let W = 4, H = 4; const p4 = new THREE.Vector4(), pass = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(sc, cam); };
  const dn = (src, w, h, to, cut) => { down.uniforms.a.value = src; down.uniforms.px.value.set(0.5 / w, 0.5 / h); down.uniforms.cut.value = cut; pass(down, to); };
  const bl = (t, k = 1) => { const w = t[0].width, h = t[0].height; blur.uniforms.a.value = t[0].texture; blur.uniforms.d.value.set(k / w, 0); pass(blur, t[1]); blur.uniforms.a.value = t[1].texture; blur.uniforms.d.value.set(0, k / h); pass(blur, t[0]); };
  return {
    C, target: main,
    resize(w, h) { W = Math.max(8, w | 0); H = Math.max(8, h | 0); main.setSize(W, H); flat.setSize(W, H); edge.uniforms.px.value.set(1 / W, 1 / H); half.forEach(t => t.setSize(W >> 1, H >> 1)); occ.forEach(t => t.setSize(W >> 1, H >> 1)); [...qtr, ...ray].forEach(t => t.setSize(W >> 2, H >> 2)); tiny.forEach(t => t.setSize(W >> 4 || 1, H >> 4 || 1)); C.asp.value = W / H; },
    setQuality(Q) { q = Q; if (main.samples !== Q.msaa) { main.samples = Q.msaa; main.dispose(); } },
    warm() { const s = new THREE.Scene(); for (const m of [down, blur, shafts, ...(q.ao ? [ao] : [])]) s.add(new THREE.Mesh(tri, m)); const f = new THREE.Scene(); f.add(new THREE.Mesh(tri, edge)); s.add(new THREE.Mesh(tri, comp)); renderer.setRenderTarget(half[0]); const a = renderer.compileAsync(s, cam); renderer.setRenderTarget(null); return Promise.all([a, renderer.compileAsync(f, cam)]); },
    render(scene, view, sun) {
      renderer.setRenderTarget(main); renderer.render(scene, view); nf.value.set(view.near, view.far); const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      dn(main.texture, W, H, half[0], 0); bl(half, 1.25); dn(half[0].texture, W >> 1, H >> 1, qtr[0], 1.0); bl(qtr, 1.1); dn(qtr[0].texture, W >> 2, H >> 2, tiny[0], 0); bl(tiny, 1); bl(tiny, 1.8);
      p4.set(...U.uSun.value.toArray(), 0).applyMatrix4(view.matrixWorldInverse).applyMatrix4(view.projectionMatrix); const x = p4.x / p4.w, y = p4.y / p4.w, vis = p4.w > 0 ? Math.max(0, 1 - Math.max(0, Math.max(Math.abs(x), Math.abs(y)) - 0.75) / 0.9) : 0;
      shafts.uniforms.sun.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5); shafts.uniforms.pw.value = vis * 0.30 * (1 - Math.min(1, Math.max(0, U.uCloud.value - 0.55) * 2.4)); if (shafts.uniforms.pw.value > 0.003) { pass(shafts, ray[0]); bl(ray, 1); } else { renderer.setRenderTarget(ray[0]); renderer.clear(); }
      if (hs) { C.iv.value.copy(view.projectionMatrix).multiply(view.matrixWorldInverse).invert(); C.eye.value.setFromMatrixPosition(view.matrixWorld); }
      C.useAo.value = q.ao ? 1 : 0; if (q.ao) { ao.uniforms.ip.value.copy(view.projectionMatrixInverse); ao.uniforms.px.value.set(1 / W, 1 / H); ao.uniforms.sc.value = view.projectionMatrix.elements[5] * 0.5; pass(ao, occ[0]); bl(occ, 1); bl(occ, 1.6); }
      pass(comp, flat); pass(edge, null); renderer.shadowMap.autoUpdate = sh;
    },
  };
}
