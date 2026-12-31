// Quality presets, automatic choice, and stepping down when the device cannot keep up.
export const TIERS = {
  low:    { name: 'low',    maxPx: 0.95e6, pr: 1.25, tex: 256, photo: 512, shadow: 1024, reach: 20, post: false, ao: false, msaa: 0, grass: 3200, near: 6, body: 0.027, head: 0.0150, mist: false, hq: false, skin: 1024 },
  medium: { name: 'medium', maxPx: 1.45e6, pr: 1.25, tex: 512, photo: 512, shadow: 2048, reach: 26, post: true, ao: false, msaa: 0, grass: 7500, near: 13, body: 0.021, head: 0.0115, mist: true, hq: true, skin: 1024 },
  high:   { name: 'high',   maxPx: 3.2e6,  pr: 1.5,  tex: 512, photo: 1024, shadow: 3072, reach: 32, post: true, ao: true, msaa: 2, grass: 15000, near: 18, body: 0.0175, head: 0.0092, mist: true, hq: true, skin: 2048 },
};
export const ORDER = ['low', 'medium', 'high'];

/** First guess from the hardware. Frame timing corrects it during play. */
export function guess(gl) {
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1, phone = /Android|iPhone|iPad|Mobile/i.test(ua) || (touch && matchMedia('(pointer:coarse)').matches);
  const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (/SwiftShader|llvmpipe|Software|Basic Render/i.test(gpu)) return 'low';
  if (phone) return (/Apple/i.test(gpu) || /Adreno \(TM\) (6[5-9]|7|8)|Mali-G(7[1-9]|[67]1\d)|Immortalis|Xclipse/i.test(gpu)) && mem >= 4 ? 'medium' : 'low';
  if (/RTX|GTX|Radeon (RX|Pro)|Apple M|Arc\(?/i.test(gpu)) return 'high';
  return cores >= 4 ? 'medium' : 'low';
}

/** A chip inside the processor, which shares the computer's memory: it starts with a little less sharpness instead of stumbling down to it. */
export function shared(gl) { const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'), gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ''; return /Intel|Iris|UHD|Vega|Radeon(\(TM\)| TM)? Graphics/i.test(gpu) && !/Arc/i.test(gpu); }

/** The preset as this chip gets it. Inside a processor the memory is the narrow place: drawing every edge twice costs a third of the picture there, and the finishing pass smooths edges anyway. */
export function preset(name, weak) { const q = { ...TIERS[name], every: name === 'high' ? 1 : 2 }; if (weak && name === 'high') { q.msaa = 0; q.every = 2; } return q; }

/** Watches frame times: trims the resolution first, then drops a tier. A quality chosen by hand stays, only its sharpness gives way. */
export function governor(apply) {
  let avg = 16, slow = 0, fast = 0, scale = 1, warm = 0, tries = 1;
  return {
    get scale() { return scale; }, get ms() { return avg; }, reset() { warm = 0; slow = fast = 0; }, set(s) { scale = s; },
    frame(ms, auto, on = true) {
      if (ms > 250) return; if (warm < 90) { warm++; avg = ms; return; } avg += (ms - avg) * 0.05; if (!on) return;
      // under about 48 pictures a second the picture gets a little coarser; a lower quality comes only under 32
      if (avg > (scale > 0.72 ? 21 : 31)) { slow++; fast = 0; } else if (avg < 18) { fast++; slow = Math.max(0, slow - 1); } else slow = Math.max(0, slow - 1);
      if (slow > 70) { slow = 0; warm = 40; if (scale > 0.72) { scale = Math.max(0.7, scale - 0.12); apply('scale'); } else if (auto && apply('down')) scale = 1; }
      if (fast > 900 * tries && scale < 1) { fast = 0; tries *= 2; /* each try costs a small jerk, so they get rarer */ scale = Math.min(1, scale + 0.1); apply('scale'); }
    },
  };
}
