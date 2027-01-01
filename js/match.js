// A hunt online from "Hunt found" to the last word: waiting for everybody, 3-2-1, the hunt, and what is left when one has fallen.
import { makeLine } from './net.js';
import { makeOnline } from './online.js';
import { killer, fillKiller } from './killer.js';
import { PEOPLE } from './people.js';
import { called, portrait } from './called.js';
const $ = s => document.querySelector(s), K = 'sohon.hunt', WHY = { old: 'There is a new version of the game. Load the page again.', none: 'This hunt is over.', over: 'This hunt is over.', late: 'The others could not wait any longer.', line: 'The line to the hunt broke, and did not come back.', server: 'The server had to stop this hunt. Nothing is lost.' };
/** game: what main.js lends: screen(k), adopt(net), hold(v), over(end, killer), home(text), text(before, after) and so on. */
export function makeMatch({ D, yard, space, others, party, note, sound, game }) {
  let line = null, net = null, wait = [0], until = 0, end = null, dead = null, card = 0, held = false, tick = 0, came = false, room = null; const mates = () => net.S.men.filter(o => o !== net.me && o.team === net.team), living = () => mates().filter(o => o.alive && !o.away);
  const store = v => { try { v ? sessionStorage.setItem(K, JSON.stringify(v)) : sessionStorage.removeItem(K); } catch { /* private window */ } };
  function enter(r) { room = r; end = dead = null; came = false; held = false; wait = []; until = performance.now() + 45e3; store({ ...r, at: Date.now() }); $('#gather h2 small').textContent = 'Hunt found'; $('#gmode').textContent = ''; $('#gwho').replaceChildren(); $('#gteam').replaceChildren(); paint(); game.screen('gather'); sound.play('thud', { v: 0.8, rate: 0.45, echo: 1 }); line = makeLine({ ...r, on: { text, up() { document.body.classList.remove('lost'); }, down() { document.body.classList.add('lost'); if (net && came) note('The line broke. Trying again', 4); }, dead: why => { const w = end; if (w) return; stop(); game.home(WHY[why] || WHY.line); } } }); }
  /** Something for a moment later in this hunt. If it was left meanwhile, the next one is not disturbed. */
  function later(f, ms) { const l = line; setTimeout(() => { if (l && line === l) f(); }, ms); }
  function stop() { store(null); clearInterval(tick); tick = 0; document.body.classList.remove('lost', 'fallen'); $('#count').hidden = true; if (line) line.close(); line = null; net = null; others.clear(); party.match(null); }
  /** The team face to face before the hunt: who they hunt as, and what they have done so far. */
  function cards(L) {
    const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; }; $('#gteam').replaceChildren(...L.map(({ s, i, you }) => {
      const [hunts, deaths, men, assists, kills, heads] = s.card || [0, 0, 0, 0, 0, 0], c = el('article', you ? 'you' : ''), img = el('img'), p = PEOPLE[s.who] || PEOPLE[0], dl = el('dl'), all = kills + men; c.dataset.seat = i; img.src = `art/menu/${portrait(s.who, s.load && s.load.slots[0])}.webp`; img.alt = ''; c.append(img, el('b', '', s.name), el('small', '', s.bot ? `${p.name}, led by the game` : `${called(s)}, ${hunts} ${hunts === 1 ? 'hunt' : 'hunts'}`)); if (s.bot) return c;
      const kda = el('p', 'kda'); for (const [n, t] of [[men, 'Kills'], [deaths, 'Deaths'], [assists, 'Assists']]) { const q = el('span'); q.append(el('b', '', n), el('i', '', t)); kda.append(q); } for (const [t, v] of [['Kill ratio', (men / Math.max(1, deaths)).toFixed(2)], ['Dead put to rest', kills], ['Headshots', all ? Math.min(100, Math.round(heads / all * 100)) + '%' : '-']]) { const q = el('div'); q.append(el('dt', '', t), el('dd', '', v)); dl.append(q); } c.append(kda, dl); return c; }));
  }
  function paint() { const n = net ? net.seats.length : 0, on = wait.filter(v => v === 2).length, s = Math.max(0, Math.ceil((until - performance.now()) / 1000)); $('#gsay').textContent = !net ? 'Opening the hunt' : on < n ? `${on} of ${n} hunters are ready. The hunt starts in ${s} s at the latest` : 'Everybody is here'; [...$('#gwho').children].forEach((l, i) => { l.className = wait[i] === 2 ? 'ready' : wait[i] ? 'loads' : ''; }); [...$('#gteam').children].forEach(c => c.classList.toggle('ready', wait[c.dataset.seat] === 2)); }
  async function text(m) {
    switch (m.t) {
      case 'hunt': until = performance.now() + m.left; if (net) { party.hello(); line.say({ t: 'ready' }); break; } {
        const N = net = makeOnline({ m, D, yard, space, send: b => line && line.send(b), now: () => performance.now() }), l = line; $('#gmode').textContent = `${party.NAMES[m.mode]}, ${['', 'solo', 'duos', 'trios'][m.side]}`; $('#gwho').replaceChildren(...m.seats.map(s => { const e = document.createElement('li'); e.textContent = s.name; if (s.team === N.team) e.classList.add('own'); e.dataset.team = s.team === N.team ? 'yours' : ''; return e; })); const crew = m.seats.map((s, i) => ({ s, i, you: i === m.you })).filter(q => q.s.team === N.team); if (crew.length > 1) cards(crew); paint(); tick = setInterval(paint, 500);
        party.match({ you: m.you, say: d => l.say(d), many: m.seats.filter(s => s.team === N.team).length > 1, ids: m.seats.flatMap((s, i) => (s.team === N.team ? ['s' + i] : [])) }); const shown = performance.now(); await Promise.all([others.cast(N.S.men, N.seats, N.team, N.you), game.adopt(N, () => net === N)]); if (net !== N) return; await new Promise(r => setTimeout(r, Math.max(0, (crew.length > 1 ? 6000 : 2600) - performance.now() + shown))); /* "Hunt found" stays long enough to be read */ if (net === N) l.say({ t: 'ready' }); } break;
      case 'wait': wait = m.in; until = performance.now() + m.left; paint(); break;
      case 'count': clearInterval(tick); held = true; count(m.ms); game.play(true); break;
      case 'go': clearInterval(tick); $('#count').hidden = true; held = false; if (m.again) net.resume(); came = true; if (!end) game.play(false); break;
      case 's': if (net) { const a = net.me, x = a.x, y = a.y, z = a.z; net.text(m); game.moved(a.x - x, a.y - y, a.z - z); } break;
      case 'end': if (end || !net) break; end = m; store(null); if (m.out || !living().length) later(over, m.out ? 1100 : 3500); else paintCard(); break;
      case 'mark': if (net) game.marked(m); break;
      case 'voice': party.voice.hear(m.d); break; case 'near': party.near(m); break;
    }
  }
  function count(ms) { const t = performance.now() + ms, el = $('#count'); let was = 0; el.hidden = false; const go = () => { if (el.hidden || !held) return; const n = Math.ceil((t - performance.now()) / 1000); if (n !== was && n > 0) { was = n; el.firstElementChild.textContent = n; el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); sound.play('thud', { v: 0.9, rate: 0.7 }); } setTimeout(go, 60); }; go(); }
  function over() { if (!net) return; const e = end || { out: false, lines: [], sum: 0, m: {}, secs: Math.round(net.S.t / 60), found: net.S.found }, k = dead; stop(); game.over(e, k); }
  // --- after falling ---
  function fell(e) { dead = killer(e, net.seats, D, net.you); card = 0; if (!living().length) return; later(() => { if (net && !net.me.alive && living().length) { document.body.classList.add('fallen'); game.free(); paintCard(); } }, 2700); }
  function paintCard() { if (!document.body.classList.contains('fallen')) return; fillKiller($('#fkill'), dead); const w = net.S.men[net.watched], L = living(); const me = net.me, hot = me.down && me.burn > 0, L0 = D.hunter.bars, i = me.caps.findLastIndex(v => v > 0); $('#fsay').textContent = hot ? 'Your body is burning! A teammate has to put the fire out' : me.down ? 'Your team can still raise you' : me.ash ? 'Your body has burnt. Nobody can raise you any more' : 'Nobody can raise you any more'; $('#fallen').classList.toggle('burns', hot);
    /* the bars that are left to come back with. The one on the right burns away first */ const B = $('#fbars'); B.hidden = !me.down; if (B.childNodes.length !== L0.length) B.replaceChildren(...L0.map(n => { const e = document.createElement('i'); e.style.flexGrow = n; e.append(document.createElement('b')); return e; })); [...B.childNodes].forEach((e, k) => { e.className = me.caps[k] <= 0 ? 'lost' : hot && k === i ? 'hot' : ''; e.firstChild.style.width = `${me.caps[k] <= 0 ? 0 : Math.round(100 * (k === i ? 1 - (me.char || 0) / me.caps[k] : 1))}%`; }); $('#fwatch').textContent = w && w !== net.me ? `Watching ${w.name}` : ''; $('#fnext').hidden = L.length < 2; }
  $('#fnext').onclick = () => { if (line) line.say({ t: 'watch' }); later(() => net && paintCard(), 200); }; $('#fleave').onclick = () => leave();
  /** Leaves the hunt for good. */
  function leave() { if (!line) return; const l = line, had = end; if (had) { over(); return; } l.say({ t: 'leave' }); store(null); const k = dead, N = net, on = came; stop(); if (on && N) game.quit(N, k); else game.home(''); }
  return {
    enter, leave, get net() { return net; }, get held() { return held; }, get on() { return !!line; }, get ping() { return line ? line.ping : -1; }, living, fell, /** Shows the team a place. */ mark(q) { if (line && came) line.say({ t: 'mark', ...q }); },
    raised() { dead = null; document.body.classList.remove('fallen'); game.play(false); },
    /** A few times a second. */
    watch() { if (!net || !came) return; if (!net.me.alive && end && !end.out && !living().length && !card) { card = 1; later(over, 3500); } if (document.body.classList.contains('fallen')) { if (net.me.alive) this.raised(); else paintCard(); } },
    /** The page was loaded again in the middle of a hunt. */
    again() { try { const r = JSON.parse(sessionStorage.getItem(K) || 'null'); if (r && Date.now() - r.at < 45 * 60e3) { enter({ room: r.room, token: r.token }); $('#gather h2 small').textContent = 'Back to the hunt'; return true; } } catch { /* nothing kept */ } return false; },
  };
}
