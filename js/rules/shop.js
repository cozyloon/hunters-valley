// Money, hunters and guns. Everything is earned in hunts. A hunter who dies is gone, with what they carried. Three free hunters are always there: by chance, with weapons by chance, and when one has died another one comes. After a death the player has nobody until they choose again.
// No page or storage here, so the server can use the same rules later. A "store" is plain data; every function changes it and says whether it could.
const whole = (v, most = 1e9) => Math.max(0, Math.min(most, Math.floor(Number(v) || 0)));

/** How many different hunters there are. */
export const PEOPLE_COUNT = 6;
/** The places of the free hunters among the player's hunters: the first of them, and how many. They come after those who can be hired. */
export const FREE = PEOPLE_COUNT, FREES = 3;
const chance = () => Math.random() * 4294967296 >>> 0;
export const open = (P, seed = chance()) => tidy({ money: P.start, men: P.hunters.map(() => null), stock: {}, who: FREE, seed, xp: 0 }, P);

// --- experience ---
/** The level that so much experience makes. of: P.levels for the player, P.levels.man for one hunter. */
export const level = (of, xp) => { let n = 1, left = xp; for (; n < of.most; n++) { const c = of.base + of.step * (n - 1); if (left < c) break; left -= c; } return n; };
/** How much experience a level begins with. */
export const begins = (of, n) => of.base * (n - 1) + of.step * (n - 1) * (n - 2) / 2;
/** Is this level high enough to buy it? all: those who played before there were levels keep everything open. */
export const opens = (P, k) => (Object.hasOwn(P.levels.open, k) ? P.levels.open[k] : 1);
export const may = (s, P, k) => !!s.all || level(P.levels, s.xp) >= opens(P, k);
/** Beginners lose neither the hunter nor what was carried. */
export const guarded = (s, P) => level(P.levels, s.xp) < P.levels.guard;
/** What a hunt taught, line by line. The dead learn too, only not from the bounty and the way home. */
export function lessons(P, m, out) { const G = P.levels.gain, L = [['The dead', m.kills * G.kill + m.heads * G.head], ['Hunters', (m.men || 0) * G.man + (m.bots || 0) * G.bot], ['Traces', m.clues * G.clue], ['The demon', m.demons * G.demon + m.banished * G.banished], ['Bounty', out ? m.bounty * G.bounty : 0], ['Escape', out ? G.escape : 0]].map(([n, v]) => [n, Math.round(v) || 0]).filter(l => l[1] > 0); return { lines: L, sum: L.reduce((a, l) => a + l[1], 0) }; }
/** For players from before: the experience their record is worth. */
const past = (P, r) => { const G = P.levels.gain, n = k => whole(r && r[k]); return whole(n('kills') * G.kill + n('heads') * G.head + n('men') * G.man + n('demons') * G.demon + n('bounty') * G.bounty + n('escaped') * G.escape + n('hunts') * G.clue); };
/** A free hunter. The same seed always brings the same one, so the page and the server agree without asking. others: free hunters whose face and name must not come again now. */
export function chanced(P, seed, others = []) {
  let a = seed >>> 0; const next = n => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); }, F = P.free;
  const L = [...Array(PEOPLE_COUNT).keys()].filter(i => !others.some(o => o.look === i)), look = L[next(L.length)], N = F.names[F.women.includes(look) ? 1 : 0].filter(n => !others.some(o => o.name === n)), name = N[next(N.length)], gear = F.gear.map(L => L[next(L.length)]);
  return { gear, aid: F.aid, ammo: ['', ''], trap: '', traps: 0, bomb: '', bombs: 0, hunts: 0, xp: 0, look, name, lent: [...gear] };
}
/** Whose face a hunter has: one of the six. */
export const face = (s, i = s.who) => (i >= FREE ? s.men[i].look : i);
const bring = (P, i) => ({ gear: [...P.hunters[i].gear], aid: P.hunters[i].aid, ammo: ['', ''], trap: '', traps: 0, bomb: '', bombs: 0, hunts: 0, xp: 0 });
const held = (P, m) => { const k = Object.hasOwn(P.traps, String(m.trap)) ? m.trap : '', n = k ? whole(m.traps, P.traps[k].most) : 0; const b = P.bombs && Object.hasOwn(P.bombs, String(m.bomb)) ? m.bomb : '', c = b ? whole(m.bombs, P.bombs[b].most) : 0; return { trap: n ? k : '', traps: n, bomb: c ? b : '', bombs: c }; };
/** A saved set, or null if there is none or it makes no sense. */
function kit(P, q) { if (!q || typeof q !== 'object' || !Array.isArray(q.gear)) return null; const gear = [0, 1, 2].map(k => q.gear[k]); if (gear.some((g, k) => typeof g !== 'string' || !Object.hasOwn(P.guns, g) || P.guns[g].slot !== k)) return null; return { gear, ammo: [0, 1].map(k => { const a = q.ammo && q.ammo[k]; return Object.hasOwn(P.ammo[gear[k]] || {}, String(a)) ? a : ''; }), aid: whole(q.aid, P.aid.most), ...held(P, q) }; }
/** Makes sure that what was saved can be used: free hunters are always there, and nobody holds what does not exist. record: only needed for a save from before there were levels. lost: the chosen hunter has died, and nobody has been chosen since. Before the free hunter came by chance two of the six were free: those two stay with whoever has used them. */
export function tidy(s, P, record = null) {
  const seed = s && Number.isInteger(s.seed) ? s.seed >>> 0 : chance(), old = !(s && Array.isArray(s.men) && s.men[FREE]), plain = m => !(m.hunts > 0 || m.traps > 0 || m.bombs > 0 || (m.ammo || []).some(Boolean) || (m.gear || []).some(g => P.guns[g] && P.guns[g].price)), known = [];
  const r = { money: whole(s && s.money), men: [...P.hunters, ...Array(FREES).fill(null)].map((h, i) => { const m = s && s.men && s.men[i], by = h ? null : chanced(P, seed + i - FREE, known), add = o => { if (!h) known.push(o); return o; }; if (!m || typeof m !== 'object' || old && P.once.includes(i) && plain(m)) return h ? null : add(by); const base = h || by, gear = [0, 1, 2].map(k => { const g = m.gear && m.gear[k]; return P.guns[g] && P.guns[g].slot === k ? g : base.gear[k]; }); return add({ gear, ammo: [0, 1].map(k => { const a = m.ammo && m.ammo[k]; return Object.hasOwn(P.ammo[gear[k]] || {}, String(a)) ? a : ''; }), aid: whole(m.aid, P.aid.most), ...held(P, m), hunts: whole(m.hunts), xp: whole(m.xp), ...(!h && { look: whole(m.look, PEOPLE_COUNT - 1), name: P.free.names.flat().includes(m.name) ? m.name : by.name, lent: by.gear.map((g, k) => { const q = m.lent && m.lent[k]; return P.free.gear[k].includes(q) ? q : g; }) }) }); }), stock: {}, who: whole(s && s.who), seed, lost: !!(s && s.lost), ...(s && Array.isArray(s.men) && s.xp === undefined ? { xp: past(P, record), all: true } : { xp: whole(s && s.xp), all: !!(s && s.all) }), sets: Array.from({ length: P.levels.sets }, (_, i) => kit(P, s && Array.isArray(s.sets) ? s.sets[i] : null)) };
  for (const g in P.guns) if (P.guns[g].price) r.stock[g] = whole(s && s.stock && s.stock[g], 99); if (!r.men[r.who]) r.who = FREE; return r;
}
export function hire(s, P, i) { const h = P.hunters[i]; if (!h || s.men[i] || s.money < h.price) return false; s.money -= h.price; s.men[i] = bring(P, i); s.who = i; s.lost = false; return true; }
export function choose(s, i) { if (!s.men[i]) return false; s.who = i; s.lost = false; return true; }
const lent = (m, P, g) => !!m.lent && m.lent[P.guns[g].slot] === g;
/** What it would cost to give this gun to the chosen hunter: 0 if it is free, came with this hunter or lies in the store. */
export const cost = (s, P, g) => (!P.guns[g].price || lent(s.men[s.who], P, g) || s.stock[g] > 0 || s.men[s.who].gear[P.guns[g].slot] === g ? 0 : P.guns[g].price);
export function equip(s, P, g) { const G = P.guns[g], m = s.men[s.who]; if (!G || !m) return false; const had = m.gear[G.slot], c = cost(s, P, g); if (had === g || s.money < c || c && !may(s, P, g)) return false; s.money -= c; if (G.price && !c && !lent(m, P, g)) s.stock[g]--; if (P.guns[had].price && !lent(m, P, had)) s.stock[had]++; /* what a free hunter brought stays with them, and never gets into the store */ m.gear[G.slot] = g; if (G.slot < 2) m.ammo[G.slot] = ''; return true; }
/** Special rounds for the gun in this place. They last as long as the hunter keeps that gun, and lives. '' goes back to plain ones, free. */
export function fill(s, P, k, kind) { const m = s.men[s.who], price = kind ? (P.ammo[m.gear[k]] || {})[kind] : 0; if (price === undefined || m.ammo[k] === kind || s.money < price || kind && !may(s, P, kind)) return false; s.money -= price; m.ammo[k] = kind; return true; }
export function bandage(s, P) { const m = s.men[s.who]; if (!m || m.aid >= P.aid.most || s.money < P.aid.price) return false; s.money -= P.aid.price; m.aid++; return true; }
/** One more trap. A hunter carries one kind: the other kind is sold back for what it cost. */
export function snare(s, P, k) { const m = s.men[s.who], T = P.traps[k]; if (!m || !T || !may(s, P, k) || m.trap === k && m.traps >= T.most) return false; const back = m.trap && m.trap !== k ? m.traps * P.traps[m.trap].price : 0; if (s.money + back < T.price) return false; s.money += back - T.price; m.traps = (m.trap === k ? m.traps : 0) + 1; m.trap = k; return true; }
/** One more thing to throw. The same rules as for traps. */
export function stash(s, P, k) { const m = s.men[s.who], T = P.bombs[k]; if (!m || !T || !may(s, P, k) || m.bomb === k && m.bombs >= T.most) return false; const back = m.bomb && m.bomb !== k ? m.bombs * P.bombs[m.bomb].price : 0; if (s.money + back < T.price) return false; s.money += back - T.price; m.bombs = (m.bomb === k ? m.bombs : 0) + 1; m.bomb = k; return true; }
// --- saved sets ---
/** Keeps what the chosen hunter carries now in place n. */
export function keep(s, P, n) { const m = s.men[s.who]; if (!m || !Number.isInteger(n) || n < 0 || n >= P.levels.sets) return false; s.sets[n] = kit(P, m); return true; }
export function drop(s, P, n) { if (!Number.isInteger(n) || !s.sets[n]) return false; s.sets[n] = null; return true; }
/** The chosen hunter with everything of set n: the purse as it would be, what it costs, and the level that is still missing (0: none). Nothing is changed. What the hunter has beyond the set stays. */
function dressed(s, P, n) {
  const q = Number.isInteger(n) && s.sets[n], RICH = 1e8; if (!q || !s.men[s.who]) return null; const t = JSON.parse(JSON.stringify(s)), m = t.men[t.who], real = t.all; let need = 0; t.money = RICH; const sure = (k, f) => { if (f()) return; need = Math.max(need, opens(P, k)); t.all = true; f(); t.all = real; };
  q.gear.forEach(g => { if (m.gear[P.guns[g].slot] !== g) sure(g, () => equip(t, P, g)); }); q.ammo.forEach((a, k) => { if (m.ammo[k] !== a) sure(a, () => fill(t, P, k, a)); }); while (m.aid < q.aid) if (!bandage(t, P)) break;
  for (const [kind, n, f] of [['trap', 'traps', snare], ['bomb', 'bombs', stash]]) for (let i = 0; q[n] && i < 9 && (m[kind] !== q[kind] || m[n] < q[n]); i++) sure(q[kind], () => f(t, P, q[kind])); return { t, cost: RICH - t.money, need };
}
/** What set n costs the chosen hunter now, and the level it needs if that is still missing. */
export const setCost = (s, P, n) => { const d = dressed(s, P, n); return d && { cost: d.cost, need: d.need }; };
/** Buys everything of set n that is missing: all of it, or nothing. */
export function wear(s, P, n) { const d = dressed(s, P, n); if (!d || d.need || d.cost > s.money) return false; const money = whole(s.money - d.cost); Object.assign(s, d.t, { money }); return true; }
/** What a hunt paid, line by line. m: the hunter from the rules. out: got away alive. */
export function wages(P, m, out) { const W = P.pay, k = out ? 1 : W.dead, L = [['The dead', (m.kills * W.kill + m.heads * W.head) * k], ['Hunters', (m.men || 0) * (W.man || 0) * k], ['Bots', (m.bots || 0) * (W.bot || 0) * k], ['Traces', m.clues * W.clue * k], ['The demon', m.demons * W.demon * k + m.banished * W.banished * k], ['Bounty', out ? m.bounty * W.bounty : 0], ['From the fallen', out ? whole(m.coins, 300) : 0], ['Escape', out ? W.escape : 0]].map(([n, v]) => [n, Math.round(v)]).filter(l => l[1] > 0); return { lines: L, sum: L.reduce((a, l) => a + l[1], 0) }; }
/** What a hunter takes along, in the way the hunt wants it. */
export const pack = (s, i = s.who) => { const m = s.men[i]; return m && { slots: [...m.gear], aid: m.aid, ammo: [...m.ammo], trap: m.trap, traps: m.traps, bomb: m.bomb, bombs: m.bombs }; };
/** Everything a player may do with money, by name. The server runs the same list for those who are signed in. */
export const DEEDS = { hire, choose: (s, P, i) => choose(s, i), equip, fill, bandage, snare, stash, keep, drop, wear };
export function deed(s, P, d) { return Array.isArray(d) && !(s.lost && !['hire', 'choose'].includes(d[0])) /* nobody is there to carry it */ && Object.hasOwn(DEEDS, String(d[0])) && d.slice(1).every(v => typeof v === 'number' || typeof v === 'string' && v.length < 20 && !(v in Object.prototype)) ? DEEDS[d[0]](s, P, ...d.slice(1)) : false; }
/** After a hunt. The dead leave everything behind, unless the player is still a beginner. i: who went. got: the experience, from and to, and whether the hunter was carried home. */
export function settle(s, P, m, out, i = s.who) { const w = wages(P, m, out), les = lessons(P, m, out), safe = !out && guarded(s, P) && !!s.men[i], from = s.xp; s.xp = whole(s.xp + les.sum); w.got = { ...les, from, to: s.xp, kept: safe, man: 0 }; if (s.men[i]) { s.men[i].xp = whole(s.men[i].xp + les.sum); w.got.man = s.men[i].xp; } if (!s.men[i]) { s.money = whole(s.money + w.sum); return w; } s.money = whole(s.money + w.sum); if (out || safe) { s.men[i].aid = whole(m.aid, P.aid.most); Object.assign(s.men[i], held(P, m)); if (out && Array.isArray(m.slots)) s.men[i].gear = s.men[i].gear.map((g, k) => { const q = m.slots[k]; if (q === g || typeof q !== 'string' || !Object.hasOwn(P.guns, q) || P.guns[q].slot !== k) return g; if (k < 2) { const a = m.ammo && m.ammo[k]; s.men[i].ammo[k] = Object.hasOwn(P.ammo[q] || {}, String(a)) ? a : ''; } return q; }); /* a gun taken from the fallen is theirs once they are out */ s.men[i].hunts++; } else { if (i === s.who) s.lost = true; if (i >= FREE) { s.seed = Math.imul(s.seed ^ s.seed >>> 15, 0x2C1B3C6D) + 0x9E3779B9 >>> 0; s.men[i] = chanced(P, s.seed, s.men.slice(FREE)); } else s.men[i] = null; } if (!s.men[s.who]) s.who = FREE; if ((out || safe) && i >= FREE) s.men[i].aid = Math.max(s.men[i].aid, P.free.aid); return w; }
