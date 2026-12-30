// Where a hunt should run: near the people who play it. Only the part of the world is used, as Cloudflare tells it with every request; it is kept while the lobby is open and told to nobody.
// The names are Cloudflare's own for its regions.
const n = v => (v === undefined || v === null || v === '' || !Number.isFinite(+v) ? null : +v);
/** cf: what Cloudflare knows about a request. Returns the name of a region, or '' when it is not known: then Cloudflare chooses. */
export function near(cf) {
  const x = n(cf && cf.longitude), y = n(cf && cf.latitude); switch (cf && cf.continent) {
    case 'NA': return x !== null && x < -100 ? 'wnam' : 'enam';
    case 'SA': return 'sam';
    case 'EU': return x !== null && x > 16 ? 'eeur' : 'weur';
    case 'AF': return 'afr';
    case 'OC': return 'oc';
    case 'AS': return x === null ? 'apac' : x < 60 ? 'me' : x > 115 && y !== null && y > 21 ? 'apac-ne' : x > 92 && y !== null && y < 21 ? 'apac-se' : 'apac';
    default: return '';
  }
}
/** The region of most players. list: those who have waited longest come first, and decide when it is even. */
export function middle(list) { const c = new Map(); for (const r of list) if (r) c.set(r, (c.get(r) || 0) + 1); let best = ''; for (const [r, k] of c) if (!best || k > c.get(best)) best = r; return best; }
