// Money, hunters and guns. Everything is earned in hunts. A hunter who dies is gone, with what they carried; the free ones can always be asked again.
// No page or storage here, so the server can use the same rules later. A "store" is plain data; every function changes it and says whether it could.
const whole = (v, most = 1e9) => Math.max(0, Math.min(most, Math.floor(Number(v) || 0)));

/** How many different hunters there are. */
export const PEOPLE_COUNT = 6;
export const open = P => tidy({ money: P.start, men: P.hunters.map(() => null), stock: {}, who: 0 }, P);
const bring = (P, i) => ({ gear: [...P.hunters[i].gear], aid: P.hunters[i].aid, ammo: ['', ''], trap: '', traps: 0, bomb: '', bombs: 0, hunts: 0 });
const held = (P, m) => { const k = Object.hasOwn(P.traps, String(m.trap)) ? m.trap : '', n = k ? whole(m.traps, P.traps[k].most) : 0; const b = P.bombs && Object.hasOwn(P.bombs, String(m.bomb)) ? m.bomb : '', c = b ? whole(m.bombs, P.bombs[b].most) : 0; return { trap: n ? k : '', traps: n, bomb: c ? b : '', bombs: c }; };
/** Makes sure that what was saved can be used: free hunters are always there, and nobody holds what does not exist. */
export function tidy(s, P) {
  const r = { money: whole(s && s.money), men: P.hunters.map((h, i) => { const m = s && s.men && s.men[i]; if (!m) return h.price ? null : bring(P, i); const gear = [0, 1, 2].map(k => { const g = m.gear && m.gear[k]; return P.guns[g] && P.guns[g].slot === k ? g : bring(P, i).gear[k]; }); return { gear, ammo: [0, 1].map(k => { const a = m.ammo && m.ammo[k]; return Object.hasOwn(P.ammo[gear[k]] || {}, String(a)) ? a : ''; }), aid: whole(m.aid, P.aid.most), ...held(P, m), hunts: whole(m.hunts) }; }), stock: {}, who: whole(s && s.who) };
  for (const g in P.guns) if (P.guns[g].price) r.stock[g] = whole(s && s.stock && s.stock[g], 99); if (!r.men[r.who]) r.who = r.men.findIndex(Boolean); return r;
}
export function hire(s, P, i) { const h = P.hunters[i]; if (!h || s.men[i] || s.money < h.price) return false; s.money -= h.price; s.men[i] = bring(P, i); s.who = i; return true; }
export function choose(s, i) { if (!s.men[i]) return false; s.who = i; return true; }
/** What it would cost to give this gun to the chosen hunter: 0 if it is free or lies in the store. */
export const cost = (s, P, g) => (!P.guns[g].price || s.stock[g] > 0 || s.men[s.who].gear[P.guns[g].slot] === g ? 0 : P.guns[g].price);
export function equip(s, P, g) { const G = P.guns[g], m = s.men[s.who]; if (!G || !m) return false; const had = m.gear[G.slot], c = cost(s, P, g); if (had === g || s.money < c) return false; s.money -= c; if (G.price && !c) s.stock[g]--; if (P.guns[had].price) s.stock[had]++; m.gear[G.slot] = g; if (G.slot < 2) m.ammo[G.slot] = ''; return true; }
/** Special rounds for the gun in this place. They last as long as the hunter keeps that gun, and lives. '' goes back to plain ones, free. */
export function fill(s, P, k, kind) { const m = s.men[s.who], price = kind ? (P.ammo[m.gear[k]] || {})[kind] : 0; if (price === undefined || m.ammo[k] === kind || s.money < price) return false; s.money -= price; m.ammo[k] = kind; return true; }
export function bandage(s, P) { const m = s.men[s.who]; if (!m || m.aid >= P.aid.most || s.money < P.aid.price) return false; s.money -= P.aid.price; m.aid++; return true; }
/** One more trap. A hunter carries one kind: the other kind is sold back for what it cost. */
export function snare(s, P, k) { const m = s.men[s.who], T = P.traps[k]; if (!m || !T || m.trap === k && m.traps >= T.most) return false; const back = m.trap && m.trap !== k ? m.traps * P.traps[m.trap].price : 0; if (s.money + back < T.price) return false; s.money += back - T.price; m.traps = (m.trap === k ? m.traps : 0) + 1; m.trap = k; return true; }
/** One more thing to throw. The same rules as for traps. */
export function stash(s, P, k) { const m = s.men[s.who], T = P.bombs[k]; if (!m || !T || m.bomb === k && m.bombs >= T.most) return false; const back = m.bomb && m.bomb !== k ? m.bombs * P.bombs[m.bomb].price : 0; if (s.money + back < T.price) return false; s.money += back - T.price; m.bombs = (m.bomb === k ? m.bombs : 0) + 1; m.bomb = k; return true; }
/** What a hunt paid, line by line. m: the hunter from the rules. out: got away alive. */
export function wages(P, m, out) { const W = P.pay, k = out ? 1 : W.dead, L = [['The dead', (m.kills * W.kill + m.heads * W.head) * k], ['Hunters', (m.men || 0) * (W.man || 0) * k], ['Bots', (m.bots || 0) * (W.bot || 0) * k], ['Traces', m.clues * W.clue * k], ['The demon', m.demons * W.demon * k + m.banished * W.banished * k], ['Bounty', out ? m.bounty * W.bounty : 0], ['From the fallen', out ? whole(m.coins, 300) : 0], ['Escape', out ? W.escape : 0]].map(([n, v]) => [n, Math.round(v)]).filter(l => l[1] > 0); return { lines: L, sum: L.reduce((a, l) => a + l[1], 0) }; }
/** What a hunter takes along, in the way the hunt wants it. */
export const pack = (s, i = s.who) => { const m = s.men[i]; return m && { slots: [...m.gear], aid: m.aid, ammo: [...m.ammo], trap: m.trap, traps: m.traps, bomb: m.bomb, bombs: m.bombs }; };
/** Everything a player may do with money, by name. The server runs the same list for those who are signed in. */
export const DEEDS = { hire, choose, equip, fill, bandage, snare, stash };
export function deed(s, P, d) { return Array.isArray(d) && Object.hasOwn(DEEDS, String(d[0])) && d.slice(1).every(v => typeof v === 'number' || typeof v === 'string' && v.length < 20 && !(v in Object.prototype)) ? DEEDS[d[0]](s, P, ...d.slice(1)) : false; }
/** After a hunt. The dead leave everything behind. i: who went. */
export function settle(s, P, m, out, i = s.who) { const w = wages(P, m, out); if (!s.men[i]) { s.money = whole(s.money + w.sum); return w; } s.money = whole(s.money + w.sum); if (out) { s.men[i].aid = Math.min(P.aid.most, m.aid); Object.assign(s.men[i], held(P, m)); if (Array.isArray(m.slots)) s.men[i].gear = s.men[i].gear.map((g, k) => { const q = m.slots[k]; if (q === g || typeof q !== 'string' || !Object.hasOwn(P.guns, q) || P.guns[q].slot !== k) return g; if (k < 2) { const a = m.ammo && m.ammo[k]; s.men[i].ammo[k] = Object.hasOwn(P.ammo[q] || {}, String(a)) ? a : ''; } return q; }); /* a gun taken from the fallen is theirs once they are out */ s.men[i].hunts++; } else s.men[i] = P.hunters[i].price ? null : bring(P, i); if (!s.men[s.who]) s.who = s.men.findIndex(Boolean); if (out && !P.hunters[i].price) s.men[i].aid = Math.max(s.men[i].aid, P.hunters[i].aid); return w; }
