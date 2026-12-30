// Pictures of leaves with all their smaller sizes, as plain numbers. Works in a worker of its own, or on the page where that is not possible.
// In the file the colours are on the left and the holes on the right. The smaller sizes are made so that as much stays covered as in the big one: leaves keep their gaps far away and do not melt into a lump.
export function sizes(D, w, h, edge) {
  let L = { data: new Uint8Array(w * h * 4), width: w, height: h }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w * 2 + x) * 4, o = ((h - 1 - y) * w + x) * 4; L.data[o] = D[i]; L.data[o + 1] = D[i + 1]; L.data[o + 2] = D[i + 2]; L.data[o + 3] = D[i + w * 4]; }
  const cut = edge * 255; let n = 0; for (let i = 3; i < L.data.length; i += 4) if (L.data[i] > cut) n++; const want = n / (w * h), all = [L];
  while (L.width > 1 || L.height > 1) {
    const W = Math.max(1, L.width >> 1), H = Math.max(1, L.height >> 1), S = L.data, d = new Uint8Array(W * H * 4), a = new Float32Array(W * H), bins = new Uint32Array(256), sx = L.width > 1 ? 1 : 0, sy = L.height > 1 ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let R = 0, G = 0, B = 0, A = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const k = ((y * (1 + sy) + j * sy) * L.width + x * (1 + sx) + i * sx) * 4, t = S[k + 3] + 2; R += S[k] * t; G += S[k + 1] * t; B += S[k + 2] * t; A += t; } const o = y * W + x; d[o * 4] = R / A; d[o * 4 + 1] = G / A; d[o * 4 + 2] = B / A; a[o] = A / 4 - 2; bins[Math.max(0, Math.min(255, Math.round(a[o])))]++; }
    let k = 255, seen = 0; while (k > 1 && seen + bins[k] < want * W * H) seen += bins[k--]; const s = Math.min(6, Math.max(0.5, cut / Math.max(1, k))); for (let i = 0; i < a.length; i++) d[i * 4 + 3] = Math.min(255, a[i] * s); // so many dots as before are above the edge
    L = { data: d, width: W, height: H }; all.push(L);
  }
  return all;
}
export async function open(blob, edge, canvas) { const bmp = await createImageBitmap(blob), w = bmp.width / 2, h = bmp.height, g = canvas(w * 2, h).getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); bmp.close(); return sizes(g.getImageData(0, 0, w * 2, h).data, w, h, edge); }
if (typeof document === 'undefined' && typeof self !== 'undefined' && self.postMessage) self.onmessage = async ({ data: [id, blob, edge] }) => { try { const all = await open(blob, edge, (a, b) => new OffscreenCanvas(a, b)); self.postMessage([id, all], all.map(l => l.data.buffer)); } catch { self.postMessage([id, null]); } };
