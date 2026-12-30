// What the player is told about levels: in the record, on the cards and after a hunt.
import * as shop from './rules/shop.js';
/** D: the numbers of the hunt, for the names. */
export function makeLevels({ D, P, purse }) {
  const V = P.levels, name = k => (D.guns[k] || D.arms[k] || D.trap[k] || D.bomb[k] || D.ammo[k]).name, of = (v = V, xp = purse.xp) => { const n = shop.level(v, xp), a = shop.begins(v, n), b = shop.begins(v, n + 1), top = n >= v.most; return { n, part: top ? 1 : (xp - a) / (b - a), left: top ? 0 : b - xp }; };
  /** What opens after level a, up to level b. Players from before have everything already. */
  const between = (a, b) => (purse.all ? [] : Object.keys(V.open).filter(k => V.open[k] > a && V.open[k] <= b).map(name)), next = n => { const L = Object.values(V.open).filter(v => v > n), k = L.length && !purse.all ? Math.min(...L) : 0; return k ? `Level ${k} opens: ${between(k - 1, k).join(', ')}` : ''; };
  return {
    of, next, man: xp => of(V.man, xp).n, locked: k => !shop.may(purse, P, k) && shop.opens(P, k), safe: () => shop.guarded(purse, P), guard: V.guard,
    /** After a hunt: what it taught, how far that brings the player, and what is open now or comes next. called: the hunter who went. */
    gain(el, got, called) {
      el.hidden = !got; if (!got) return; const a = of(V, got.from), b = of(V, got.to), up = b.n > a.n, now = between(a.n, b.n), on = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s) e.textContent = s; return e; }, top = on('p'), u = on('u'), i = on('i'), say = on('p', 'next', now.length ? `Now open: ${now.join(', ')}` : next(b.n) || (b.left ? `${b.left} more to level ${b.n + 1}` : ''));
      top.append(on('b', up ? 'up' : '', `Level ${b.n}`), on('span', '', `Experience +${got.sum}`)); if (got.man) top.append(on('span', '', `${called}: level ${of(V.man, got.man).n}`)); i.style.width = `${(up ? 0 : a.part) * 100}%`; u.append(i); if (a.n < V.guard && b.n >= V.guard) say.append(on('b', 'risk', 'From now on, a dead hunter and the guns are gone for good.')); el.replaceChildren(top, u, say); setTimeout(() => { i.style.width = `${b.part * 100}%`; }, el.closest('.out') ? 4300 : 500);
    },
  };
}
