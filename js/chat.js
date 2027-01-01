// The chat in the lobby: everybody who has the menu open reads it, and whoever is signed in may write. Never shown during a hunt.
import { settings, save } from './settings.js';
import { player } from './player.js';
import { tr } from './tongue.js';
const $ = s => document.querySelector(s), K = 'sohon.chat', FRESH = 15 * 60e3; /* so long a call for teammates can be answered */
const NO = { sign: 'Sign in to write here.', fast: 'Not so fast. Wait a moment.', same: 'You have just written that.', link: 'Links are not allowed here.', phone: 'Please do not share phone numbers here.', long: 'That is too long.', line: 'The server cannot be reached. Please try again.' };
const NAMES = { hunt: 'Bounty Hunt', clash: 'Bounty Clash' };

/** send(m): false if there is no line. team(): { code, mode, side } of a team that still has room, or null. code(): of the team one is in, full or not. */
export function makeChat({ send, team, code, join, signIn, click }) {
  let mem = { seen: 0, muted: {} }; try { mem = { ...mem, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch { /* private window */ } const keep = () => { try { localStorage.setItem(K, JSON.stringify(mem)); } catch { /* as above */ } };
  const box = $('#chat'), door = $('#chatdoor'), list = $('#lines'), field = $('#word'), said = $('#chatsay'); let L = [], sent = '', late = 0, open = settings.chatOpen ?? matchMedia('(pointer: fine) and (min-width: 1100px) and (min-height: 600px)').matches, picked = 0, timer = 0;
  const shown = () => document.body.dataset.screen === 'title' && $('#title').dataset.page === 'hunt' && !document.hidden, on = () => settings.chat !== false, heard = m => !mem.muted[m.by];
  const say = (t, s = 6) => { said.textContent = t; clearTimeout(timer); if (t) timer = setTimeout(() => { said.textContent = ''; }, s * 1000); };
  const el = (tag, c, t, own) => { const e = document.createElement(tag); if (c) e.className = c; if (t !== undefined) e.textContent = t; if (own) e.dataset.own = ''; return e; }, press = (t, f) => { const b = el('button', '', t); b.type = 'button'; b.onclick = e => { e.stopPropagation(); click('tab'); f(); }; return b; };
  function row(m) {
    const li = el('li', m.call ? 'call' : ''), who = el('button', 'who', m.name, true), d = new Date(m.at); li.dataset.n = m.n; who.type = 'button'; who.onclick = () => { picked = picked === m.n ? 0 : m.n; paint(true); };
    li.append(el('time', '', `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`), who); if (m.call) { li.append(el('span', '', `looks for teammates, ${NAMES[m.call.mode]}, ${m.call.side === 2 ? 'Duo' : 'Trio'}`)); if (Date.now() - m.at < FRESH && code() !== m.call.code) li.append(press('Join', () => join(m.call.code))); } else li.append(el('span', '', m.text, true));
    if (picked === m.n) { const p = el('p'); p.append(press('Mute', () => { mem.muted[m.by] = m.name; keep(); picked = 0; say('You do not see this player any more.'); paint(); }), ...(player.key ? [press('Report', () => { picked = 0; say(send({ report: m.n, key: player.key }) ? 'Reported. Thank you.' : NO.line); paint(true); })] : [])); li.append(p); } return li;
  }
  function paint(still = false) {
    const use = on(), T = team(); door.hidden = !use; $('#title').classList.toggle('chats', use && open); box.hidden = !use || !open; door.setAttribute('aria-expanded', open); const low = list.scrollHeight - list.scrollTop - list.clientHeight < 40, H = L.filter(heard);
    if (!box.hidden) { const top = list.scrollTop; list.replaceChildren(...H.map(row)); list.scrollTop = still || !low ? top : 1e6; if (picked) list.querySelector(`[data-n="${picked}"]`)?.scrollIntoView({ block: 'nearest' }); $('#quiet').hidden = H.length > 0; const s = !!player.key; $('#wordform').hidden = !s; field.placeholder = tr('Write to everybody'); $('#chatsign').hidden = s; $('#callout').hidden = !s || !T; const n = Object.keys(mem.muted).length; $('#unmute').hidden = !n; $('#unmute').textContent = `Show ${n} muted again`; }
    const last = L.length ? L.at(-1).n : 0; if (use && open && shown() && last > mem.seen) { mem.seen = last; keep(); } const news = H.filter(m => m.n > mem.seen && !m.mine).length; door.dataset.n = !open && news ? Math.min(news, 9) : ''; door.setAttribute('aria-label', !open && news ? `Chat, ${news} new` : 'Chat');
  }
  function toggle(v) { open = v; settings.chatOpen = v; save(); picked = 0; paint(); if (v) { list.scrollTop = 1e6; if (player.key && matchMedia('(pointer: fine)').matches) field.focus({ preventScroll: true }); } }
  door.onclick = () => { click(open ? 'back' : 'tab'); toggle(!open); }; $('#chatshut').onclick = () => { click('back'); toggle(false); door.focus({ preventScroll: true }); };
  $('#wordform').onsubmit = e => { e.preventDefault(); const t = field.value.trim(); if (!t || sent) return; if (!send({ say: t, key: player.key })) { say(NO.line); return; } sent = t; field.value = ''; say(''); clearTimeout(late); late = setTimeout(() => back(NO.line), 7000); };
  /** What could not be sent stands in the field again. */
  function back(t) { clearTimeout(late); if (sent && !field.value) field.value = sent; sent = ''; say(t); }
  $('#callout').onclick = () => { click('enter'); const T = team(); if (T) say(send({ call: T, key: player.key }) ? '' : NO.line); }; $('#chatsign').onclick = () => { click('tab'); signIn(); }; $('#unmute').onclick = () => { click('tab'); mem.muted = {}; keep(); say(''); paint(); };
  for (const t of ['pointerdown', 'keydown', 'keyup']) box.addEventListener(t, e => { if (t === 'keydown' && e.code === 'Escape') { if (document.activeElement === field) field.blur(); else toggle(false); } e.stopPropagation(); });
  // the keyboard of a phone covers the lower half: the chat then stands in what is left
  const V = window.visualViewport, fit = () => { const k = document.activeElement === field && V && innerHeight - V.height > 90; box.classList.toggle('typing', !!k); box.style.top = k ? V.offsetTop + 'px' : ''; box.style.height = k ? V.height + 'px' : ''; if (k) list.scrollTop = 1e6; }; V?.addEventListener('resize', fit); V?.addEventListener('scroll', fit); field.addEventListener('blur', fit); field.addEventListener('focus', fit);
  new MutationObserver(() => paint(true)).observe(document.body, { attributes: true, attributeFilter: ['data-screen', 'data-lang'] }); setInterval(() => { if (!box.hidden && shown() && L.some(m => m.call)) paint(true); }, 30e3); paint();
  return {
    /** What the server says about the chat. */
    hear(m) {
      if (m.chat) { L = m.chat; if (L.length && mem.seen > L.at(-1).n) mem.seen = 0; } else if (m.line) { const mine = !!sent && m.line.text !== undefined && m.line.name === player.name; if (mine) { clearTimeout(late); sent = ''; say(''); m.line.mine = true; } L = [...L.filter(q => q.n !== m.line.n), m.line].slice(-60); if (!heard(m.line)) return; } else if (m.gone) L = L.filter(q => !m.gone.includes(q.n)); else if (m.no) { back(m.no === 'rest' ? `Several players have reported you. You can write again in ${m.min} min.` : NO[m.no] || NO.line); return; } else return; paint();
    },
    get on() { return on(); }, paint: () => paint(true),
  };
}
