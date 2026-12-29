// The bodies of the dead, as blended volumes in village clothes. Plain numbers only, so they can be made away from the main thread.
import { vol, meshVolumes, ball, join, lin } from './sdf.js';
import { lerp } from './math.js';

const both = l => [...l, ...l.map(p => [-p[0], p[1], p[2]])], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
export const A0 = 0.7, arm = (l, z) => [0.155 + Math.sin(A0) * l, 1.37 - Math.cos(A0) * l, z]; // modelled facing +z with the arms away from the sides
export const J = [[0, 0.93, 0], [0, 1.06, 0.005], [0, 1.23, 0], [0, 1.42, -0.012], [0, 1.52, 0.012], ...both([[0.155, 1.37, -0.01], arm(0.285, -0.02), arm(0.535, 0.0)]), ...both([[0.085, 0.9, 0], [0.092, 0.49, 0.012], [0.096, 0.08, -0.02]])];
export const LOOKS = [
  { skin: '#5d5140', cloth: '#7a6a4a', top: null, hair: '#15120f', sarong: 1 },
  { skin: '#4d4436', cloth: '#4a4238', top: '#8d8470', hair: '#1b1815', trousers: 1 },
  { skin: '#665a48', cloth: '#6b3328', top: '#a59a80', hair: '#0f0d0c', skirt: 1, long: 1 },
  { skin: '#54493a', cloth: '#39464a', top: null, hair: '#6a665e', sarong: 1, turban: '#8a7a5c' },
];

export function build(k, cell, face) {
  const L = Object.fromEntries(Object.entries(LOOKS[k]).map(([n, v]) => [n, typeof v === 'string' ? lin(v) : v])), V = [], S = (b, a, c, r0, r1, o) => V.push(vol(b, a, c, r0, r1, L.skin, { k: 0.03, ...o })), C = (b, a, c, r0, r1, col, o) => V.push(vol(b, a, c, r0, r1, col, { m: 1, k: 0.03, bias: 0.006, ...o })), T = (i, x, y, z) => add(J[i], [x, y, z]), near = face < 0.012;
  // a starved trunk: ribs above, hollow below
  S(0, T(0, 0, -0.03, 0), T(0, 0, 0.05, 0), 0.098, 0.088, { wide: 1.32, deep: 0.95, k: 0.05 }); S(1, T(1, 0, -0.03, -0.012), T(1, 0, 0.08, -0.008), 0.076, 0.088, { wide: 1.22, deep: 0.82, k: 0.05 }); S(2, T(2, 0, -0.05, 0), T(2, 0, 0.1, -0.008), 0.105, 0.1, { wide: 1.24, deep: 0.86, k: 0.06 }); S(2, T(2, 0.105, 0.14, -0.018), T(2, -0.105, 0.14, -0.018), 0.043, 0.043, { k: 0.05 }); S(2, T(2, 0.11, 0.165, 0.03), T(2, 0.02, 0.15, 0.05), 0.012, 0.012, { k: 0.02 }); S(2, T(2, -0.11, 0.165, 0.03), T(2, -0.02, 0.15, 0.05), 0.012, 0.012, { k: 0.02 });
  if (!L.top) for (const s of [1, -1]) for (let i = 0; i < 4; i++) V.push(vol(2, T(2, s * 0.03, 0.055 - i * 0.034, 0.094 - i * 0.003), T(2, s * 0.115, 0.035 - i * 0.034, 0.045), 0.0055, 0.006, L.skin, { cut: true, k: 0.014 }));
  S(3, T(3, 0, -0.03, -0.01), T(4, 0, 0.03, 0), 0.043, 0.038, { k: 0.02 });
  if (L.top) { C(1, T(1, 0, -0.1, 0), T(1, 0, 0.08, 0), 0.112, 0.112, L.top, { wide: 1.2, deep: 0.92, k: 0.05, fold: 0.007 }); C(2, T(2, 0, -0.06, 0), T(2, 0, 0.1, -0.005), 0.116, 0.112, L.top, { wide: 1.26, deep: 0.9, k: 0.06, fold: 0.004 }); C(2, T(2, 0.11, 0.142, -0.018), T(2, -0.11, 0.142, -0.018), 0.052, 0.052, L.top, { k: 0.05 }); C(0, T(0, 0, -0.02, 0), T(0, 0, 0.06, 0), 0.115, 0.11, L.top, { wide: 1.3, deep: 0.98, k: 0.04, fold: 0.008 }); }
  for (const s of [0, 1]) {
    const x = s ? -1 : 1, b = 5 + s * 3, l = 11 + s * 3, sh = J[b], el = J[b + 1], wr = J[b + 2], hi = J[l], kn = J[l + 1], an = J[l + 2], d = [x * Math.sin(A0), -Math.cos(A0), 0], out = (p, t) => add(p, d.map(v => v * t)), palm = [-Math.cos(A0) * x, -Math.sin(A0), 0];
    S(b, sh, mix(sh, el, 0.5), 0.043, 0.034); S(b, mix(sh, el, 0.5), el, 0.034, 0.029); S(b + 1, el, mix(el, wr, 0.35), 0.031, 0.03); S(b + 1, mix(el, wr, 0.35), wr, 0.029, 0.02);
    if (L.top) { C(b, sh, mix(sh, el, s ? 0.95 : 0.6), 0.056, 0.055, L.top, { fold: 0.005, k: 0.035 }); if (s) C(b + 1, el, mix(el, wr, 0.5), 0.05, 0.05, L.top, { fold: 0.006 }); }
    const k2 = out(wr, 0.082); S(b + 2, wr, k2, 0.02, 0.025, { wide: 1.2, deep: 0.6, side: [0, 0, 1], k: 0.02 }); if (near) for (let i = 0; i < 4; i++) { const z = -0.027 + i * 0.018, a = add(k2, [0, 0, z]), m = add(out(a, 0.034), palm.map(v => v * 0.012)), e = add(out(m, 0.022), palm.map(v => v * 0.03)); S(b + 2, a, m, 0.0082, 0.0074, { k: 0.007 }); S(b + 2, m, e, 0.0074, 0.0045, { k: 0.005 }); } else S(b + 2, k2, add(out(k2, 0.05), palm.map(v => v * 0.03)), 0.022, 0.012, { wide: 1.4, deep: 0.6, side: [0, 0, 1] }); S(b + 2, add(out(wr, 0.03), [0, 0, 0.022]), add(out(wr, 0.07), [palm[0] * 0.02, palm[1] * 0.02, 0.05]), 0.0095, 0.007, { k: 0.01 });
    S(l, hi, kn, 0.07, 0.043, { k: 0.04 }); S(l + 1, kn, mix(kn, an, 0.35), 0.043, 0.045); S(l + 1, mix(kn, an, 0.35), an, 0.044, 0.026); S(l + 2, add(an, [0, -0.035, -0.03]), add(an, [0, -0.05, 0.05]), 0.03, 0.026); S(l + 2, add(an, [0, -0.05, 0.05]), add(an, [x * 0.008, -0.06, 0.13]), 0.028, 0.019, { wide: 1.35, deep: 0.8 });
    if (L.trousers) { C(l, hi, kn, 0.092, 0.072, L.cloth, { fold: 0.006, k: 0.04 }); C(l + 1, kn, mix(kn, an, s ? 0.8 : 0.45), 0.072, 0.068, L.cloth, { fold: 0.009 }); }
    else { const end = L.skirt ? 0.9 : s ? 0.62 : 0.5; C(l, add(hi, [0, 0.02, 0]), kn, 0.108, 0.105, L.cloth, { fold: 0.008, k: 0.1, wide: 1.05 }); C(l + 1, add(kn, [-x * 0.01, 0.02, 0]), mix(kn, an, end), 0.105, 0.112, L.cloth, { fold: 0.012, k: 0.1, wide: 1.08 }); }
  }
  if (!L.trousers) { C(0, T(0, 0, -0.02, 0), T(0, 0, 0.055, 0), 0.112, 0.106, L.cloth, { wide: 1.3, deep: 1, k: 0.04, fold: 0.003 }); C(0, T(0, 0.03, 0.06, 0.08), T(0, 0.05, -0.05, 0.12), 0.034, 0.026, L.cloth, { k: 0.02, fold: 0.006 }); }
  const body = meshVolumes(V, cell, { skin: 0.024 }), H = [], h = J[4], Q = (a, c, r0, r1, col = L.skin, o = {}) => H.push(vol(4, add(h, a), add(h, c), r0, r1, col, { k: 0.016, ...o }));
  Q([0, 0.105, -0.018], [0, 0.112, -0.03], 0.083, 0.08, L.skin, { wide: 0.9, k: 0.04 }); Q([0, 0.09, 0.028], [0, 0.115, 0.024], 0.06, 0.06, L.skin, { k: 0.04 }); // skull and brow
  for (const s of [1, -1]) { Q([s * 0.038, 0.062, 0.055], [s * 0.056, 0.058, 0.03], 0.015, 0.014); Q([s * 0.014, 0.098, 0.083], [s * 0.046, 0.1, 0.066], 0.011, 0.009); H.push(vol(4, add(h, [s * 0.024, 0.079, 0.096]), add(h, [s * 0.038, 0.079, 0.088]), 0.0155, 0.014, L.skin, { cut: true, k: 0.01 })); H.push(vol(4, add(h, [s * 0.052, 0.034, 0.056]), add(h, [s * 0.058, 0.018, 0.03]), 0.015, 0.014, L.skin, { cut: true, k: 0.02 })); Q([s * 0.075, 0.085, -0.01], [s * 0.078, 0.06, -0.006], 0.015, 0.009, L.skin, { wide: 0.45, k: 0.01 }); Q([s * 0.055, 0.035, 0.0], [s * 0.03, -0.028, 0.045], 0.015, 0.012, L.skin, { k: 0.02 }); }
  Q([0, 0.09, 0.083], [0, 0.058, 0.096], 0.007, 0.0095, L.skin, { k: 0.01 }); Q([0, 0.034, 0.05], [0, 0.03, 0.066], 0.03, 0.022, L.skin, { k: 0.02 }); Q([0, -0.035, 0.05], [0, -0.034, 0.066], 0.022, 0.017, L.skin, { k: 0.02 }); // the jaw hangs
  H.push(vol(4, add(h, [0, 0.0, 0.05]), add(h, [0, -0.002, 0.095]), 0.021, 0.024, lin('#1a0a08'), { cut: true, k: 0.008, wide: 1.0 })); Q([0, 0.0, 0.03], [0, 0.0, 0.05], 0.024, 0.02, lin('#200b09'), { m: 1, k: 0.004 }); for (const [y, w] of [[0.0165, 0.02], [-0.0195, 0.017]]) for (const s of [1, -1]) Q([s * 0.003, y, 0.082], [s * w, y, 0.066], 0.0052, 0.005, lin('#9a8c62'), { m: 4, k: 0.002, bias: 0.004 });
  Q([0, -0.07, -0.012], [0, 0.03, -0.012], 0.038, 0.04, L.skin, { k: 0.02 });
  if (L.turban) for (let i = 0; i < 3; i++) Q([-0.02, 0.135 + i * 0.016, -0.02], [0.02, 0.138 + i * 0.016, -0.022], 0.088 - i * 0.012, 0.086 - i * 0.012, L.turban, { m: 1, k: 0.008, bias: 0.008, fold: 0.003 }); else { Q([0, 0.118, -0.034], [0, 0.12, -0.04], 0.087, 0.084, L.hair, { m: 2, k: 0.006, bias: k === 1 ? -0.004 : 0.003, fold: 0.003, wide: 0.93 }); H.push(vol(4, add(h, [0, 0.075, 0.095]), add(h, [0, 0.02, 0.08]), 0.056, 0.07, L.skin, { cut: true, k: 0.004 })); H.pop(); }
  if (L.long) { for (const s of [1, -1]) { Q([s * 0.05, 0.16, 0.02], [s * 0.078, 0.02, 0.02], 0.022, 0.017, L.hair, { m: 2, k: 0.02, fold: 0.003 }); Q([s * 0.078, 0.02, 0.02], [s * 0.07, -0.15, 0.05], 0.017, 0.006, L.hair, { m: 2, k: 0.02, fold: 0.003 }); } Q([0, 0.1, -0.09], [0, -0.16, -0.09], 0.05, 0.03, L.hair, { m: 2, k: 0.03, wide: 1.4, deep: 0.7, fold: 0.005 }); }
  const eye = s => ball(4, add(h, [s * 0.0305, 0.079, 0.0725]), 0.0125, [0.75, 0.62, 0.30]);
  return join([body, meshVolumes(H, face, { skin: 0.02 }), eye(1), eye(-1)]);
}
