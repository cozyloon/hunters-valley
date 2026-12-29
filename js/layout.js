// Where the touch buttons are and how large. The player drags them where the thumbs reach.
import { settings, save } from './settings.js';
const $ = s => document.querySelector(s), all = () => [...document.querySelectorAll('#pad [data-b]')], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** settings.pad: button -> [across, down, size]. Across and down are parts of the screen, so it fits after turning too. */
export function place() { const P = settings.pad && typeof settings.pad === 'object' ? settings.pad : {}; for (const b of all()) { const [x, y, s] = Array.isArray(P[b.dataset.b]) ? P[b.dataset.b].map(Number) : [0, 0, 1], ok = [x, y, s].every(Number.isFinite); b.style.translate = ok && (x || y) ? `${(x * 100).toFixed(2)}vw ${(y * 100).toFixed(2)}vh` : ''; b.style.scale = ok && s !== 1 ? s : ''; } }
export function makeLayout({ click }) {
  let hand = null, last = null, shown = []; const at = b => { const v = (settings.pad ||= {})[b.dataset.b]; return Array.isArray(v) ? v : (settings.pad[b.dataset.b] = [0, 0, 1]); }, on = () => document.body.classList.contains('arrange');
  const choose = b => { if (last) last.classList.remove('held'); last = b; if (b) b.classList.add('held'); $('#less').disabled = $('#larger').disabled = !b; };
  /** Nothing may be pushed off the screen, where it could never be reached again. */
  const inside = b => { place(); const r = b.getBoundingClientRect(), v = at(b); v[0] += (clamp(r.left, 2, Math.max(2, innerWidth - r.width - 2)) - r.left) / innerWidth; v[1] += (clamp(r.top, 2, Math.max(2, innerHeight - r.height - 2)) - r.top) / innerHeight; place(); };
  const pad = $('#pad'); pad.addEventListener('pointerdown', e => { if (!on()) return; const b = e.target.closest('[data-b]'); if (!b) return; e.preventDefault(); choose(b); const v = at(b); hand = { b, x: e.clientX, y: e.clientY, a: v[0], c: v[1] }; try { b.setPointerCapture(e.pointerId); } catch { /* a made-up pointer */ } });
  addEventListener('pointermove', e => { if (!hand) return; const v = at(hand.b); v[0] = hand.a + (e.clientX - hand.x) / innerWidth; v[1] = hand.c + (e.clientY - hand.y) / innerHeight; place(); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (!hand) return; inside(hand.b); hand = null; save(); });
  const size = k => { if (!last) return; click(); const v = at(last); v[2] = clamp(+(v[2] + k).toFixed(2), 0.7, 1.6); inside(last); save(); }; $('#less').onclick = () => size(-0.1); $('#larger').onclick = () => size(0.1);
  $('#before').onclick = () => { click(); settings.pad = {}; place(); save(); }; $('#arranged').onclick = () => { click('back'); close(); };
  function open() { shown = all().filter(b => b.hidden); shown.forEach(b => { b.hidden = false; }); choose(null); document.body.classList.add('arrange'); } function close() { document.body.classList.remove('arrange'); choose(null); shown.forEach(b => { b.hidden = true; }); shown = []; }
  place(); return { open, close, get on() { return on(); } };
}
