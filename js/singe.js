// Flames along the edges of the picture for devices without the finishing pass (js/post.js): the same flames, worked out small and drawn large.
import { clamp, smooth } from './math.js';

const W = 128, H = 72, N = 64;
/** el: what covers the picture. Answers with a function: how strong (0 to 1), and the time. */
export function makeSinge(el) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = H; el.append(c); const img = g.createImageData(W, H), D = img.data, T = new Float32Array(N * N), E = new Float32Array(W * H); let s = 7, last = -1, on = false;
  for (let i = 0; i < T.length; i++) { s = s * 16807 % 2147483647; T[i] = s / 2147483647; }
  const ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 63, b = (i + 1) & 63, p = (j & 63) * N, q = ((j + 1) & 63) * N, t = T[p + a] + (T[p + b] - T[p + a]) * u; return t + (T[q + a] + (T[q + b] - T[q + a]) * u - t) * v; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const X = Math.abs(x / (W - 1) - 0.5) * 2, Y = Math.abs(y / (H - 1) - 0.5) * 2; E[y * W + x] = Math.max(X, Y) + Math.hypot(X, Y) * 0.05; }
  return (k, time) => {
    if (k < 0.01) { if (on) { on = false; el.style.opacity = 0; } return; } if (!on) { on = true; last = -1; el.style.opacity = 1; } if (time - last < 0.045 && time >= last) return; last = time;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const o = i * 4; if (E[i] < 0.62) { D[o + 3] = 0; continue; } /* turned lattices, so that no squares show; tall tongues that rise */ const u = x * 0.8 + y * 0.42, v = y * 0.55 - x * 0.36, n = ns(u * 0.14, v * 0.13 + time * 2) * 0.42 + ns(x * 0.3 - y * 0.12 + 9, y * 0.2 + x * 0.09 + time * 4.2) * 0.36 + ns(u * 0.62 + time, v * 0.5 + time * 6.5) * 0.22, f = smooth(0.84, 1.2, E[i] + (n - 0.5) * 0.46) * k, hot = f * f * smooth(0.42, 0.8, n) * 0.9; D[o] = 255 * clamp(0.42 + f * 0.6 + hot * 0.4); D[o + 1] = 255 * clamp(0.06 + f * 0.3 * n + hot * 0.62); D[o + 2] = 255 * clamp(0.01 + hot * 0.16); D[o + 3] = 255 * clamp(f * 1.15); }
    g.putImageData(img, 0, 0);
  };
}
