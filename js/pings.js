// The marks that a team shows each other, drawn over the picture: where, what and how far. rules/pings.js says what they may be.
import { THREE } from './gfx.js';
import { STAY } from './rules/pings.js';
const I = { place: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 1 0 0-7z', danger: 'M12 5.500v8M12 16.800v1.400', hand: 'M7 10.500h10v7H7zM9.500 10.500v-2.300h5v2.300', gun: 'M5 11h13v2.200h-6l-1.500 4H8l.8-4H5z', body: 'M7 15.500h10M9 12.500a1.800 1.800 0 1 0 0-.1zM12 13h5', clue: 'M12 6c3.200 4 4 5.600 4 7.500a4 4 0 0 1-8 0C8 11.600 8.800 10 12 6z', trap: 'M6.500 15c1.400-6 9.600-6 11 0zM9 15l1-2M12 15v-2.400M15 15l-1-2', exit: 'M8 18V6.500h6V18M14 12h4.500m-2-2 2 2-2 2' };
const ICON = { place: 'place', man: 'danger', dead: 'danger', demon: 'danger', aid: 'hand', rounds: 'hand', gun: 'gun', blade: 'gun', bounty: 'hand', body: 'body', clue: 'clue', trap: 'trap', exit: 'exit' };
const NAME = { place: '', man: 'Enemy', dead: 'The dead', demon: '', aid: 'Bandages', rounds: 'Ammunition', gun: 'A gun', blade: 'Throwing knife', bounty: 'Bounty', body: 'A body', clue: 'A trace', trap: 'A trap', exit: 'Way out' };
export function makePings(box) {
  const L = new Map(), v = new THREE.Vector3(), put = (o, k, s, f) => { if (o[k] !== s) { o[k] = s; f(s); } };
  /** Takes away the mark of one hunter, or all. */
  const drop = i => { for (const [k, q] of L) if (i === undefined || k === i) { q.e.remove(); L.delete(k); } };
  return {
    drop, get list() { return [...L.values()]; },
    /** i: whose. Everybody has one: a new one takes the place of the old. who: the name, if it is not the own. */
    add(i, m, who = '', boss = '') {
      drop(i); const e = document.createElement('div'), n = document.createElement('b'), f = document.createElement('small'), s = m.k === 'demon' ? boss : m.k === 'place' && m.hot ? 'Danger' : NAME[m.k]; e.className = m.hot ? 'mark hot' : 'mark'; e.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="d" d="M12 1.500 22.500 12 12 22.500 1.500 12z"/><path class="i" d="${I[m.hot ? 'danger' : ICON[m.k]]}"/><path class="to" d="M12-7l4.500 5h-9z"/></svg>`;
      n.textContent = s; const o = document.createElement('i'); o.textContent = who; o.dataset.own = ''; e.append(n, f, o); box.append(e); L.set(i, { ...m, i, e, f, left: STAY[m.hot ? 1 : 0], was: {} });
    },
    /** from: where the distance is measured from. aim: 0..1, so that a mark never covers what is aimed at. */
    update(dt, camera, from, aim = 0) {
      const w = innerWidth, h = innerHeight; for (const [i, q] of L) {
        if ((q.left -= dt) <= 0) { drop(i); continue; } v.set(q.x, q.y + 0.25, q.z).applyMatrix4(camera.matrixWorldInverse); const back = v.z > -0.1, sx = v.x, sy = v.y; v.applyMatrix4(camera.projectionMatrix); let x = v.x, y = v.y; const edge = 1 - 54 / w, top = 1 - 224 / h, low = -1 + 150 / h /* clear of what is written above and below */, out = back || Math.abs(x) > edge || y > top || y < low; let a = 0;
        if (out) { /* beside or behind: it waits at the edge and points the way */ if (back) { const l = Math.hypot(sx, sy) || 1; x = sx / l * 9; y = (sy / l - 0.35) * 9; } const k = Math.min(edge / Math.max(1e-6, Math.abs(x)), (y > 0 ? top : -low) / Math.max(1e-6, Math.abs(y))); a = Math.atan2(x * w, y * h); x *= k; y *= k; }
        const X = (x + 1) / 2 * w, Y = (1 - y) / 2 * h, mid = Math.hypot(X - w / 2, Y - h / 2), o = Math.min(1, q.left / 1.2) * (mid < 90 ? 1 - 0.72 * aim * (1 - mid / 90) - 0.25 * (1 - mid / 90) : 1); q.e.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`; put(q.was, 'o', o.toFixed(2), s => { q.e.style.opacity = s; }); put(q.was, 'out', out, s => q.e.classList.toggle('out', s)); if (out) q.e.style.setProperty('--a', `${a.toFixed(2)}rad`);
        put(q.was, 'far', Math.round(Math.hypot(q.x - from.x, q.y - from.y, q.z - from.z)), s => { q.f.textContent = `${s} m`; }); }
    },
  };
}
