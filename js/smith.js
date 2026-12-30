// The tools of the gunsmith: plates with rounded edges, turned barrels, carved stocks, bent straps, screws, and how worn steel and oiled wood look.
import { THREE, mat, Mesh3 } from './gfx.js';

export const LOW = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).get('q') === 'low';
/** Colours of the metals. */
export const STEEL = [0.115, 0.118, 0.128], BLUE = [0.052, 0.058, 0.074], BRIGHT = [0.34, 0.335, 0.325], BRASS = [0.5, 0.335, 0.135], CASE = [0.17, 0.155, 0.14], HOLE = [0.008, 0.008, 0.009];
const KIND = new Map([[BRASS, 2], [CASE, 1], [HOLE, 3]]);
/** A soft line through points of any number of measures, n steps between two of them. */
export function curve(P, n) {
  const out = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) for (let s = 0; s < n; s++) { const t = s / n, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); out.push(b.map((v, k) => { let m0 = (c[k] - a[k]) / 2, m1 = (d[k] - v) / 2; const q = c[k] - v; if (Math.abs(m0) > 3 * Math.abs(q)) m0 = 3 * q; if (Math.abs(m1) > 3 * Math.abs(q)) m1 = 3 * q; const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1; })); }
  out.push([...P.at(-1)]); return out;
}
const ARC = LOW ? 2 : 4, ROUND = LOW ? 1 : 3, WAY = { x: (u, v, w) => [w, v, u], y: (u, v, w) => [u, w, v], z: (u, v, w) => [u, v, w] };
/** Corners [u, v, r] with a radius become arcs. The line comes back anticlockwise. */
function rounded(P) {
  let o = []; P.forEach((p, i) => { const r = p[2] || 0; if (!r) { o.push([p[0], p[1]]); return; } const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]], la = Math.hypot(...ua), lb = Math.hypot(...ub), k = Math.min(r, la * 0.49, lb * 0.49); for (let s = 0; s <= ARC; s++) { const t = s / ARC, q = 1 - t; o.push([p[0] + ua[0] / la * k * q * q + ub[0] / lb * k * t * t, p[1] + ua[1] / la * k * q * q + ub[1] / lb * k * t * t]); } });
  o = o.filter((p, i) => { const q = o[(i + 1) % o.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }); let s = 0; o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s < 0 ? o.reverse() : o;
}
/** Every point also carries what it is made of (uv: kind of metal and engraving, or the way around the wood and the checkering) and how worn it is (aSway). */
export class Smith extends Mesh3 {
  constructor() { super(); this.kind = 0; this.eng = 0; this.own = null; }
  paint(r, g, b) { super.paint(r, g, b); this.kind = KIND.get(r) || 0; this.eng = 0; return this; }
  /** What is no metal: cloth, clay, cord and wood, or with a shine: glass and glaze. */
  soft(r, g, b, shine = false) { super.paint(r, g, b); this.kind = shine ? 5 : 4; this.eng = 0; return this; }
  engrave(k = 1) { this.eng = k; return this; }
  v(x, y, z, nx, ny, nz, s = 0, t = 0, w = 0, c = this.color) { return super.v(x, y, z, nx, ny, nz, this.own ? this.own[0] : this.kind, this.own ? this.own[1] : this.eng, w, c); }
  /** A plate cut along a line of corners [u, v, radius] and as thick as from a to b, with softly rounded edges. axis x: u is z and v is y. axis z: u is x and v is y. axis y: u is x and v is z. */
  plate(P, a, b, { r = 0.0012, axis = 'x', wear = 1 } = {}) {
    const C = rounded(P), n = C.length, at = WAY[axis], mid = (a + b) / 2, H = Math.abs(b - a) / 2; r = Math.min(r, H * 0.98);
    const E = C.map((p, i) => { const q = C[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; }), out = []; // the way out of every side
    C.forEach((p, i) => { const e = E[(i + n - 1) % n], f = E[i], d = e[0] * f[0] + e[1] * f[1], k = 1 / Math.max(0.35, 1 + d), m = [(e[0] + f[0]) * k, (e[1] + f[1]) * k]; if (d > 0.8) { const l = Math.hypot(e[0] + f[0], e[1] + f[1]); out.push([p, m, [(e[0] + f[0]) / l, (e[1] + f[1]) / l], 1]); } else out.push([p, m, e, 0], [p, m, f, 1]); });
    const N = out.length; for (const s of [1, -1]) {
      const base = this.size; for (let j = 0; j <= ROUND; j++) { const t = j / ROUND * Math.PI / 2, c = Math.cos(t), q = Math.sin(t); for (const [p, m, o] of out) this.v(...at(p[0] - m[0] * r * (1 - c), p[1] - m[1] * r * (1 - c), mid + s * (H - r + r * q)), ...at(o[0] * c, o[1] * c, s * q), 0, 0, wear * (0.35 + 0.65 * Math.sin(2 * t))); }
      const wall = this.size; for (const [p, , o] of out) this.v(...at(p[0], p[1], mid + s * Math.max(0, H - r * 2.2)), ...at(o[0], o[1], 0)); const mids = this.size; for (const [p, , o] of out) this.v(...at(p[0], p[1], mid), ...at(o[0], o[1], 0));
      for (let i = 0; i < N; i++) { if (!out[i][3]) continue; const k = (i + 1) % N; for (let j = 0; j < ROUND; j++) this.q(base + j * N + i, base + j * N + k, base + (j + 1) * N + k, base + (j + 1) * N + i); this.q(wall + i, wall + k, base + k, base + i); this.q(mids + i, mids + k, wall + k, wall + i); }
      const inner = d => C.map((p, i) => { const e = E[(i + n - 1) % n], f = E[i], k = 1 / Math.max(0.35, 1 + e[0] * f[0] + e[1] * f[1]); return new THREE.Vector2(p[0] - (e[0] + f[0]) * k * d, p[1] - (e[1] + f[1]) * k * d); }), L = inner(r), f0 = this.size; for (const p of L) this.v(...at(p.x, p.y, mid + s * H), ...at(0, 0, s), 0, 0, wear * 0.3); for (const t of THREE.ShapeUtils.triangulateShape(L, [])) this.i.push(f0 + t[0], f0 + t[1], f0 + t[2]);
    } return this;
  }
  /** Rows of points become a smooth skin. round: every row closes. W(i, j): how worn. own(i, j): what else a point carries. */
  skin(R, round, W = null, own = null, face = null) {
    const base = this.size, h = R.length, w = R[0].length, d = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { const j0 = round ? (j + w - 2) % (w - 1) : Math.max(0, j - 1), j1 = round ? (j + 1) % (w - 1) : Math.min(w - 1, j + 1), a = d(R[i][j0], R[i][j1]), b = d(R[Math.max(0, i - 1)][j], R[Math.min(h - 1, i + 1)][j]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; if (own) this.own = own(i, j); this.v(...R[i][j], n[0] / l, n[1] / l, n[2] / l, 0, 0, W ? W(i, j) : 0); }
    { let q = 0; for (let i = 0; i < h; i++) { const m = [0, 1, 2].map(k => R[i].reduce((a, p) => a + p[k], 0) / w); for (let j = 0; j < w; j++) { const k = (base + i * w + j) * 3, o = face || d(m, R[i][j]); q += this.n[k] * o[0] + this.n[k + 1] * o[1] + this.n[k + 2] * o[2]; } } if (q < 0) for (let k = base * 3; k < (base + h * w) * 3; k++) this.n[k] *= -1; } // the light side is outside
    this.own = null; for (let i = 0; i < h - 1; i++) for (let j = 0; j < w - 1; j++) { const a = base + i * w + j; this.q(a, a + 1, a + w + 1, a + w); } return this;
  }
  /** A carved piece along z through [z, y, half width, half height, squareness, x]. free: it follows its own line down and back, as a grip does. check(z, y): above a half is cut with checkering. */
  loft(S, { n = LOW ? 10 : 22, steps = LOW ? 3 : 6, free = false, cap = true, check = null, wear = null, soft = 0.0022 } = {}) {
    const C = curve(S.map(s => [s[0], s[1], s[2], s[3], s[4] || 2, s[5] || 0]), steps), R = [], own = []; if (cap) { const e = (i, k) => { const c = [...C[i]], o = C[i ? i - 1 : 1], l = Math.hypot(c[0] - o[0], c[1] - o[1]) || 1; const L = []; for (const t of LOW ? [1] : [0.15, 0.5, 1]) { const q = [...c], f = Math.sqrt(1 - (1 - t) ** 2); q[2] = c[2] - soft * (1 - f); q[3] = c[3] - soft * (1 - f); q[0] = c[0] + (o[0] - c[0]) / l * Math.min(soft * t, l * 0.45 * t); q[1] = c[1] + (o[1] - c[1]) / l * Math.min(soft * t, l * 0.45 * t); L.push(q); } return k ? L.reverse() : L; }; const a = e(0, 0), b = e(C.length - 1, 1); C.splice(0, 1, ...a); C.splice(C.length - 1, 1, ...b); }
    C.forEach((c, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tz = free ? (b[0] - a[0]) / l : 1, ty = free ? (b[1] - a[1]) / l : 0, L = [], O = []; let s = 0; for (let j = 0; j <= n; j++) { const t = (j % n) / n * 6.28319, x = Math.cos(t), y = Math.sin(t), e = 2 / c[4], X = c[2] * Math.sign(x) * Math.abs(x) ** e, Y = c[3] * Math.sign(y) * Math.abs(y) ** e, p = [c[5] + X, c[1] + Y * tz, c[0] - Y * ty]; if (j) { const q = L[j - 1]; s += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); } L.push(p); O.push([s, check ? check(p[2], p[1], p[0]) : 0]); } R.push(L); own.push(O); });
    const h = R.length - 1; this.skin(R, true, (i, j) => Math.max(cap && (i < 3 || i > h - 3) ? 0.8 : 0, wear ? wear(R[i][j][2], R[i][j][1]) : 0), check || this.wood ? (i, j) => own[i][j] : null);
    if (cap) for (const i of [0, h]) { const m = R[i], c = [0, 1, 2].map(k => m.slice(0, n).reduce((a, p) => a + p[k], 0) / n), a = C[i], o = C[i ? h - 1 : 1], l = Math.hypot(a[0] - o[0], a[1] - o[1]) || 1, N = [0, (a[1] - o[1]) / l, (a[0] - o[0]) / l]; if (!free) { N[1] = 0; N[2] = Math.sign(N[2]); } const f = this.size; if (this.wood) this.own = [0, 0]; this.v(...c, ...N); for (let j = 0; j <= n; j++) this.v(...m[j], ...N); this.own = null; for (let j = 0; j < n; j++) this.i.push(f, f + 1 + j, f + 2 + j); }
    return this;
  }
  /** Turned on the lathe: [along, radius] points; every corner gets a small worn edge. eight: with eight flats. The ends close where the radius is 0. */
  turn(P, { x = 0, y = 0, z = 0, n = LOW ? 11 : 20, axis = 'z', eight = false, edge = 0.0007 } = {}) {
    const at = { z: (r, q, a) => [r, q, a], x: (r, q, a) => [a, q, r], y: (r, q, a) => [r, a, q] }[axis], L = [];
    P.forEach((p, i) => { const a = P[i - 1], b = P[i + 1]; if (!a || !b) { L.push([p[0], p[1], 0]); return; } const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1e-9, lv = Math.hypot(...v) || 1e-9, d = (u[0] * v[0] + u[1] * v[1]) / lu / lv; if (d > 0.93 || !edge) { L.push([p[0], p[1], 0]); return; } const cu = Math.min(edge, lu * 0.3), cv = Math.min(edge, lv * 0.3), fu = Math.min(edge * 3.5, lu * 0.45), fv = Math.min(edge * 3.5, lv * 0.45), out = (u[0] * v[1] - u[1] * v[0]) * Math.sign(P.at(-1)[0] - P[0][0] || 1) < 0 ? 1 : 0; L.push([p[0] - u[0] / lu * fu, p[1] - u[1] / lu * fu, 0], [p[0] - u[0] / lu * cu, p[1] - u[1] / lu * cu, out], [p[0] + v[0] / lv * cv, p[1] + v[1] / lv * cv, out], [p[0] + v[0] / lv * fv, p[1] + v[1] / lv * fv, 0]); });
    const A = []; if (eight) for (let k = 0; k < 8; k++) for (const [d, w] of [[-20.5, 0.9], [-15, 0], [15, 0], [20.5, 0.9]]) A.push([k * 45 + d, k * 45, w]); else for (let s = 0; s < n; s++) A.push([s / n * 360, s / n * 360, 0]); A.push(A[0]);
    const base = this.size, w = A.length; let sg = 0; L.forEach((p, i) => { const N = [0, 0]; const add = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-9) { N[0] += -(b[1] - a[1]) / l; N[1] += (b[0] - a[0]) / l; } }; if (i) add(L[i - 1], p); if (i < L.length - 1) add(p, L[i + 1]); const l = Math.hypot(...N) || 1; N[0] /= l; N[1] /= l; const S = Math.sign(P.at(-1)[0] - P[0][0]) || 1; sg = S; for (const [a, f, q] of A) { const t = a * 0.0174533, g = f * 0.0174533, R = p[1] * (eight ? 1 / Math.cos(t - g) : 1); this.v(...at(x + Math.cos(t) * R, y + Math.sin(t) * R, z + p[0]).map((v, k) => v), ...at(Math.cos(g) * N[1] * S, Math.sin(g) * N[1] * S, N[0] * S), 0, 0, Math.max(p[2], q)); } });
    for (let i = 0; i < L.length - 1; i++) for (let s = 0; s < w - 1; s++) { const a = base + i * w + s; this.q(a, a + 1, a + w + 1, a + w); } return this;
  }
  /** A bent strap through [z, y] points, w wide and t thick. */
  strap(P, w, t, { p = 3.4, steps = LOW ? 2 : 4, n = LOW ? 6 : 10 } = {}) { return this.loft(P.map(q => [q[0], q[1], (q[2] || w) / 2, (q[3] || t) / 2, p]), { free: true, steps, n, soft: 0.0008, wear: () => 0.42 }); }
  /** The head of a screw on a side: s is 1 for the right side and -1 for the left. up: on the top instead. */
  screw(x, y, z, s = 1, r = 0.0028, turn = z * 90) { const c = this.color, k = this.kind, h = r * 0.34, up = s === 0; this.turn(up ? [[-h * 0.2, r], [h * 0.6, r], [h * 1.12, 0]] : [[-h * 0.2 * s, r], [h * 0.6 * s, r], [h * 1.12 * s, 0]], up ? { axis: 'y', x, y: z, z: y, n: LOW ? 6 : 10, edge: 0 } : { axis: 'x', x: z, y, z: x, n: LOW ? 6 : 10, edge: 0 }); if (LOW) return this; this.paint(HOLE); up ? this.box(x, y + h * 0.86, z, r * 1.75, h * 0.7, r * 0.3, [0, turn, 0]) : this.box(x + s * h * 0.86, y, z, h * 0.7, r * 1.75, r * 0.3, [turn, 0, 0]); this.color = c; this.kind = k; return this; }
  /** Cord or leather wound around z (or y) from a to b. at(t) gives the middle and the two half widths. */
  wind(a, b, at, turns, r, axis = 'z') { const n = Math.ceil(turns * (LOW ? 6 : 12)), P = []; for (let i = 0; i <= n; i++) { const t = i / n, [cx, cy, hw, hh] = at(t), q = t * turns * 6.28319, l = a + (b - a) * t; P.push(axis === 'z' ? [cx + Math.cos(q) * hw, cy + Math.sin(q) * hh, l, r] : [cx + Math.cos(q) * hw, l, cy + Math.sin(q) * hh, r]); } return this.tube(P, LOW ? 3 : 5, { cap: true }); }
  /** Triangles are turned so that they face the way their points say. */
  build() { const P = this.p, N = this.n, I = this.i; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; if ((uy * vz - uz * vy) * (N[a] + N[b] + N[c]) + (uz * vx - ux * vz) * (N[a + 1] + N[b + 1] + N[c + 1]) + (ux * vy - uy * vx) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } return super.build(); }
}
/** The same tools for wood: every point knows how far around the piece it is. */
export class Carver extends Smith { constructor() { super(); this.wood = true; } }

const HEAD = 'varying vec3 vO, vK, vF;', BUMP = 'vec3 cut(vec3 N, float h){ vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), a = cross(sy, N), b = cross(N, sx); float d = dot(sx, a); vec3 g = sign(d)*(dFdx(h)*a + dFdy(h)*b); return normalize(abs(d)*N - g + N*1e-12); }\n';
/** Steel, brass and what is worn off them. */
export const metalM = (more = {}) => mat({ vertexColors: true, metalness: 1, roughness: 0.34, side: THREE.DoubleSide }, { key: 'smith-metal' + (more.key || ''), fGlow: more.fGlow, uniforms: more.uniforms, vHead: 'attribute float aSway; ' + HEAD, vPos: 'vO = position; vK = vec3(uv, aSway); vF = normal;', fHead: HEAD + BUMP + (more.fHead || '') + `
float scroll(vec2 p){ vec2 c = floor(p), f = fract(p) - .5; float s = mod(c.x + c.y, 2.)*2. - 1.; f.x *= s; float r = length(f), a = atan(f.y, f.x); float l = abs(fract(r*4.6 - a*.15915) - .5)*2., leaf = abs(sin(a*3. + r*14.))*smoothstep(.12, .4, r); return smoothstep(.34, .1, l)*step(r, .47) + smoothstep(.8, .98, leaf)*step(r, .5)*.6; }`,
  fColor: `vec3 nA = texture2D(uNoise, vO.zy*5. + vO.x*3.).rgb, nB = texture2D(uNoise, vO.zy*31. + vO.x*17.).rgb; float gn = nA.g, gf = nB.b, br = texture2D(uNoise, vec2(vO.z*3., (abs(vF.y) > .7 ? vO.x : vO.y)*90.)).g, wr = 0., rs = 0., en = 0., soft = step(3.5, vK.x), hole = step(2.5, vK.x)*(1. - soft), yel = step(1.5, vK.x)*(1. - hole)*(1. - soft);
if (soft > .5) diffuseColor.rgb *= .62 + .55*gn + (gf - .5)*.45; else
if (hole < .5) {
  if (vK.x > .5 && yel < .5) { float q = nA.r*.55 + texture2D(uNoise, vO.zy*14. + vO.x*9. + .37).g*.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.062, .088, .15), smoothstep(.44, .66, q)*.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.21, .115, .05), smoothstep(.5, .3, q)*.38); }
  diffuseColor.rgb *= .72 + .5*gn + (br - .5)*.16;
  float far = 1. - smoothstep(.25, .8, fwidth(vO.z)*620.); if (vK.y > .01 && far > .01) { en = scroll(vO.zy*82.)*vK.y*far*smoothstep(.8, .97, abs(vF.x)); diffuseColor.rgb *= 1. - en*.72; }
  wr = smoothstep(.35, 1.15, vK.z + (gf - .5)*.6 + (gn - .5)*.6); diffuseColor.rgb = mix(diffuseColor.rgb, yel > .5 ? vec3(.8, .57, .27) : vec3(.33, .32, .3), wr*.75);
  rs = smoothstep(.56, .9, gf*.45 + gn*.6)*(1. - wr)*(yel > .5 ? .4 : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, yel > .5 ? vec3(.12, .1, .05) : vec3(.085, .042, .02), rs*.4);
}` + (more.fColor || ''), fRough: 'roughnessFactor = soft > .5 ? (vK.x > 4.5 ? .14 + gf*.14 : .84) : hole > .5 ? .95 : clamp(.25 + (gn - .4)*.4 + (br - .5)*.16 + gf*.12 - wr*.06 + rs*.35 + en*.3, .16, .85);', fNormal: 'if (soft + hole > .5) metalnessFactor = 0.; if (soft > .5) normal = normalize(normal + (nB - .5)*(vK.x > 4.5 ? .04 : .2)); else if (hole < .5) { normal = normalize(normal + (nB - .5)*.035 + (br - .5)*.05); if (en > .0) normal = cut(normal, -en*.00035); }' + (more.fEnd || '') });
/** Oiled wood. up: its grain runs along y. */
export const woodM = up => mat({ vertexColors: true, roughness: 0.5 }, { key: up ? 'smith-wood-y' : 'smith-wood', vHead: 'attribute float aSway; ' + HEAD, vPos: `vO = position${up ? '.xzy' : ''}; vK = vec3(uv, aSway); vF = normal;`, fHead: HEAD + BUMP, fColor: `float w1 = texture2D(uNoise, vec2(vO.y*3. + vO.x*2., vO.z*.8)).g, w2 = texture2D(uNoise, vec2(vO.y*46. + vO.x*31., vO.z*2.3)).b, w3 = texture2D(uNoise, vec2((vO.y - vO.x)*70., vO.z*2.2)).r;
float ring = length(vec2(vO.x*1.3 + .02, vO.y - .05 + (w1 - .5)*.05))*300. + w1*7., rg = .5 + .5*sin(ring), fl = texture2D(uNoise, vec2(vO.z*16., vO.y*2.)).g; diffuseColor.rgb *= .46 + .34*smoothstep(.1, .9, rg) + .5*(w1 - .35) + .6*(w2 - .5) + (fl - .5)*.22; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))), .16); diffuseColor.rgb *= 1. - .45*smoothstep(.54, .8, w3);
float dent = smoothstep(.7, .85, texture2D(uNoise, vO.zy*19. + vO.x*11.).b); diffuseColor.rgb *= 1. - dent*.45; float hd = texture2D(uNoise, vO.zy*4. + vO.x*3.).r; diffuseColor.rgb *= .78 + .4*smoothstep(.3, .6, hd);
float ck = step(.5, vK.y), eb = 1. - smoothstep(.0, .05, abs(vK.y - .5)), dg = 0., near = 1. - smoothstep(.2, .7, fwidth(vO.z)*560.); if (ck > .5) { vec2 g = vec2(vO.z*.86 + vK.x*.5, vO.z*.86 - vK.x*.5)*560.; g = abs(fract(g) - .5)*2.; dg = max(g.x, g.y); diffuseColor.rgb *= mix(.62, 1.02 - .85*smoothstep(.45, 1., dg), near); } diffuseColor.rgb *= 1. - eb*.6*step(.02, vK.y);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*1.7 + .012, smoothstep(.75, 1.2, vK.z + (w2 - .5)*.9)*.55);`, fRough: 'roughnessFactor = clamp(.36 + .22*w2 + .25*smoothstep(.54, .8, w3) + dent*.2 + ck*.18, .2, .9);', fNormal: 'normal = cut(normal, (rg*.00003 - smoothstep(.54, .8, w3)*.00005)*near - dent*.00025 - (ck > .5 ? smoothstep(.4, 1., dg)*.0005*near : 0.));' });
