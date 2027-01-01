// Speaking to whoever stands close by, friend or enemy. Strangers never get a line to each other: the sound goes to the match server,
// which hands it only to hunters within a few steps and keeps nothing. Small enough for that: 16,000 values a second, 4 bits each.
export const RATE = 16000, PIECE = 1920, MOST = 1320; // values in one piece (120 ms), and the longest piece as it travels
const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], MOVE = [-1, -1, -1, -1, 2, 4, 6, 8];
/** One step of IMA ADPCM. q: { v, i }, the value and the place in the table. */
function turn(q, c) { const s = STEP[q.i]; let d = s >> 3; if (c & 4) d += s; if (c & 2) d += s >> 1; if (c & 1) d += s >> 2; q.v = Math.max(-32768, Math.min(32767, q.v + (c & 8 ? -d : d))); q.i = Math.max(0, Math.min(88, q.i + MOVE[c & 7])); return q.v; }
/** Sound (-1 to 1) to bytes. Each piece stands for itself, so a lost one does no harm. q: goes on from piece to piece. */
export function pack(f, q = { v: 0, i: 0 }) {
  const b = new Uint8Array(3 + (f.length + 1 >> 1)); b[0] = q.v & 255; b[1] = q.v >> 8 & 255; b[2] = q.i;
  for (let k = 0; k < f.length; k++) { const s = STEP[q.i], x = Math.max(-1, Math.min(1, f[k])) * 32767; let d = x - q.v, c = 0; if (d < 0) { c = 8; d = -d; } if (d >= s) { c |= 4; d -= s; } if (d >= s >> 1) { c |= 2; d -= s >> 1; } if (d >= s >> 2) c |= 1; turn(q, c); b[3 + (k >> 1)] |= k & 1 ? c << 4 : c; }
  return b;
}
export function unpack(b) { const q = { v: (b[0] | b[1] << 8) << 16 >> 16, i: Math.min(88, b[2]) }, f = new Float32Array((b.length - 3) * 2); for (let k = 0; k < f.length; k++) f[k] = turn(q, k & 1 ? b[3 + (k >> 1)] >> 4 : b[3 + (k >> 1)] & 15) / 32768; return f; }
export const text = b => { let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s); };
export const bytes = s => { let t = ''; try { t = atob(s); } catch { return null; } return t.length < 8 ? null : Uint8Array.from(t, c => c.charCodeAt(0)); };
/** Is anything being said? Silence is never sent. Gives the pieces to send: with the one before the first word, and a little after the last. */
export function makeGate(loud = 0.008, after = 3) { let left = 0, before = null; return f => { let e = 0; for (const v of f) e += v * v; if (Math.sqrt(e / f.length) > loud) { const L = left || !before ? [f] : [before, f]; left = after; before = null; return L; } if (left > 0) { left--; return [f]; } before = f; return []; }; }

/** send(piece): to the server. speak(id, sound, place): see audio.js. */
export function makeNear({ send, speak, now = () => performance.now() }) {
  let ctx = null, src = null, node = null, track = null, heard = -1e9, turnNo = 0;
  const stop = () => { turnNo++; if (src) { src.disconnect(); node.port.onmessage = null; node.disconnect(); } if (ctx) ctx.close().catch(() => {}); ctx = src = node = track = null; };
  return {
    get on() { return !!track; }, /** Somebody close by is speaking. */ get heard() { return now() - heard < 450; },
    /** t: the open microphone, or nothing. Resolves to whether it works. */
    async mic(t) {
      if (t === track) return true; stop(); if (!t) return true; const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC || !globalThis.AudioWorkletNode) return false; track = t; const mine = turnNo, c = ctx = new AC();
      try { await c.audioWorklet.addModule(new URL('./tap.worklet.js', import.meta.url)); if (mine !== turnNo) return true; c.resume().catch(() => {}); src = c.createMediaStreamSource(new MediaStream([t])); node = new AudioWorkletNode(c, 'tap', { numberOfOutputs: 0 }); const gate = makeGate(), q = { v: 0, i: 0 }; node.port.onmessage = e => { for (const f of gate(e.data)) send(text(pack(f, q))); }; src.connect(node); return true; } catch { if (mine === turnNo) stop(); return false; }
    },
    /** m: { i, x, y, z, a } from the server. */
    hear(m) { const b = typeof m.a === 'string' ? bytes(m.a) : null; if (!b) return; heard = now(); speak(m.i, unpack(b), m); },
    stop,
  };
}
