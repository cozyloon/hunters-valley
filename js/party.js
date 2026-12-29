// Who hunts together: which hunt, how many, the team and its code, the search, and talking to each other.
import { makeGate } from './net.js';
import { makeVoice, speakers } from './voice.js';
import { settings, save } from './settings.js';
import { player, purse, sync } from './player.js';
import { cardOf } from './name.js';
import { pack } from './rules/shop.js';
import { PEOPLE } from './people.js';
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], clock = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const WHY = { old: 'There is a new version of the game. Load the page again.', none: 'There is no team with this code.', full: 'This team is full already.', flood: 'The server asked for a pause. Try again in a moment.', line: 'The server cannot be reached. Check your connection and try again.' };
const NOMIC = { NotAllowedError: 'The microphone is blocked. Allow it for this page in the browser.', NotFoundError: 'No microphone found.', NotReadableError: 'Another program is using the microphone.' };
/** found({ room, token }): a hunt has been found. note(text): said during a hunt. */
export function makeParty({ lobby, D, P, click, found, note }) {
  settings.mode = settings.mode === 'clash' ? 'clash' : 'hunt'; settings.side = [1, 2, 3].includes(settings.side) ? settings.side : 1; let team = null, seekAt = 0, wait = false, back = null, n = 0, line = null, said = '', late = 0, told = '';
  const say = t => { said = t; paint(); }, mates = () => (team ? team.mates.filter(m => m.id !== team.you) : []), host = () => !team || team.host === team.you, mine = () => team && team.mates.find(m => m.id === team.you), T = () => (settings.mode === 'clash' ? { ...D.task, ...D.task.clash } : D.task);
  const gate = makeGate({ who: () => ({ name: player.name, who: purse.who, load: pack(purse), card: cardOf(player.record), ...(player.key ? { key: player.key } : {}) }), on: {
    team(m) { const had = team && team.mates.length; team = m; said = ''; settings.mode = m.mode; settings.side = m.side; seekAt = m.seek >= 0 ? performance.now() - m.seek : 0; wait = false; if (had && m.mates.length > had) click('hire'); lobby.team(mates()); voice.roster(m.mates.map(q => q.id)); if (had !== m.mates.length) voice.hello(); paint(); },
    pool(k) { n = k; paint(); }, voice: d => voice.hear(d),
    found(m) { const t = team; back = t && (t.mates.length > 1 || settings.side > 1) ? t.code : null; team = null; seekAt = 0; wait = false; n = 0; found(m); }, bye(why) { team = null; seekAt = 0; wait = false; lobby.team([]); voice.clear(); if (why === 'none' || why === 'full') settings.side = 1; say(WHY[why] || WHY.line); } } });
  const voice = makeVoice({ me: () => (line ? 's' + line.you : team ? team.you : ''), send: d => (line ? line.say({ t: 'voice', d }) : gate.voice(d)), out: speakers(), ear: settings.ear !== false, change: () => talk(), blocked: () => tell('One of your teammates cannot be reached by voice. A network is in the way.') });
  const tell = t => (line ? note(t, 4) : say(t)), code = () => team && (team.side > 1 || team.mates.length > 1) ? team.code : '';

  function pick(mode, side) { if (seekAt || wait) return; if (team && !host()) { say('Only the one who made the team can change this.'); return; } if (side < (team ? team.mates.length : 1)) { say('There are more of you than that.'); return; } settings.mode = mode; settings.side = side; save(); said = ''; if (team) { if (side === 1 && team.mates.length < 2) leave(); else gate.set(mode, side); } else if (side > 1) gate.open({ mode, side }); paint(); }
  function leave() { gate.stop(); team = null; seekAt = 0; wait = false; back = null; lobby.team([]); voice.clear(); paint(); }
  /** Find a hunt, or be ready, or stop. */
  async function go() {
    if (seekAt || mine()?.ready) { if (settings.side === 1 && mates().length === 0) leave(); else gate.ready(false); return; } if (wait) return; wait = true; said = ''; paint(); try { await sync(); } catch { /* the server uses what it knows */ } if (!wait) return; if (team && gate.on) { gate.load(); gate.ready(true); } else gate.open({ mode: settings.mode, side: settings.side, ready: 1 }); setTimeout(() => { if (wait) { wait = false; paint(); } }, 8000);
  }
  const NAMES = { hunt: 'Bounty Hunt', clash: 'Bounty Clash' }, TEXT = { hunt: 'Find three traces, kill the demon that lives there and bring out a bounty.', clash: 'The demon is dead. Banish it, take the only bounty and get out.' };
  function paint() {
    all('#modes button').forEach(b => b.setAttribute('aria-checked', b.dataset.v === settings.mode)); all('#sides button').forEach(b => b.setAttribute('aria-checked', +b.dataset.v === settings.side)); $('#mtext').textContent = TEXT[settings.mode]; const t = T(); $('#limit').textContent = `${t.time / 60} min`; $('#worth').textContent = `Rs ${P.pay.bounty}${t.bounties > 1 ? ` x ${t.bounties}` : ''}`;
    const c = code(), M = team ? team.mates : [], seek = !!seekAt, m = mine(); $('#team').hidden = !c; $('#code').textContent = c; $('#mates').replaceChildren(...M.map(q => { const l = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); l.dataset.id = q.id; b.textContent = q.name; s.textContent = `${PEOPLE[q.who] ? PEOPLE[q.who].name : ''}${q.id === team.host ? ', leads' : ''}${q.ready ? ', ready' : ''}`; l.append(b, s); if (q.ready) l.className = 'ready'; return l; })); $('#joinform').hidden = settings.side < 2 || !!mates().length || seek; $('#leaveteam').hidden = !mates().length;
    $('#gosay').textContent = said; const go = $('#go'); go.textContent = seek || m && m.ready ? 'Stop' : wait ? 'One moment' : M.length > 1 ? 'Ready' : 'Find a hunt'; $('#alone').hidden = seek || M.length > 1; $('#title').classList.toggle('seeking', seek || !!(m && m.ready)); $('#seek b').textContent = seek ? clock((performance.now() - seekAt) / 1000) : ''; $('#seek small').textContent = seek ? `Searching for hunters, ${NAMES[settings.mode]}` : 'Waiting for your team'; $('#seek span').textContent = !seek ? `${M.filter(q => q.ready).length} of ${M.length} ready` : n > 1 ? `${n} hunters are searching` : 'You are the first one searching. If nobody comes within half a minute, hunters led by the game (marked as bots) join you.'; talk();
  }
  setInterval(() => { voice.tick(); if (seekAt && document.body.dataset.screen === 'title') paint(); }, 250);
  /** The buttons for microphone and speaker, wherever they are. */
  function talk() { const on = !!(line ? line.many : code()) && voice.can; all('.talk').forEach(t => { t.hidden = !on; }); document.body.classList.toggle('duo', !!(line && line.many)); all('[data-talk]').forEach(b => { const k = b.dataset.talk, v = k === 'mic' ? voice.mic : voice.ear; b.classList.toggle('held', v); b.setAttribute('aria-pressed', v); b.setAttribute('aria-label', k === 'mic' ? (v ? 'Microphone on' : 'Microphone off') : v ? 'Speaker on' : 'Speaker off'); }); all('#mates li').forEach(l => { l.dataset.voice = l.dataset.id === (team && team.you) ? (voice.mic ? 1 : 0) : voice.mark(l.dataset.id); }); }
  async function toggle(k) { if (k === 'mic') { const why = await voice.setMic(!voice.mic); if (why) tell(NOMIC[why] || 'The microphone could not be used.'); } else { voice.setEar(!voice.ear); settings.ear = voice.ear; save(); } talk(); }
  all('[data-talk]').forEach(b => { b.addEventListener('click', e => { e.preventDefault(); toggle(b.dataset.talk); }); }); addEventListener('keydown', e => { if (e.repeat || e.target.closest?.('input, select') || !(line && line.many)) return; if (e.code === 'KeyN') toggle('mic'); else if (e.code === 'KeyB') toggle('ear'); });
  all('#modes button').forEach(b => { b.onclick = () => { click('tab'); pick(b.dataset.v, settings.side); }; }); all('#sides button').forEach(b => { b.onclick = () => { click('tab'); pick(settings.mode, +b.dataset.v); }; });
  const join = c => { c = String(c || '').toUpperCase().replace(/[^2-9A-HJ-NP-Z]/g, ''); if (c.length !== 5) { say('A code has five letters or numbers.'); return; } leave(); said = 'Joining'; paint(); gate.open({ mode: settings.mode, side: settings.side, team: c }); };
  $('#joinform').onsubmit = e => { e.preventDefault(); click(); $('#joincode').blur(); join($('#joincode').value); $('#joincode').value = ''; }; $('#leaveteam').onclick = () => { click('back'); settings.side = 1; save(); leave(); };
  $('#copy').onclick = async () => { click(); const url = `${location.origin}/?team=${code()}`; try { if (matchMedia('(pointer:coarse)').matches && navigator.share) await navigator.share({ title: 'Sohon Dadayama', url }); else { await navigator.clipboard.writeText(url); say('The link is copied. Send it to your friends.'); } } catch (e) { if (e.name !== 'AbortError') say(url); } };
  return { go, join, leave, paint, voice, get seeking() { return !!seekAt || wait; }, get many() { return mates().length > 0; }, get team() { return team; }, NAMES,
    start() { paint(); const c = new URLSearchParams(location.search).get('team'); if (c) { history.replaceState(null, '', location.pathname); join(c); } else if (settings.side > 1) gate.open({ mode: settings.mode, side: settings.side }); },
    /** The player has changed name, hunter or guns. */ changed() { const k = JSON.stringify([player.name, player.key, purse.who, pack(purse)]); if (k === told) return; told = k; clearTimeout(late); if (!team) return; late = setTimeout(async () => { try { await sync(); } catch { /* later */ } gate.load(); }, 700); },
    /** l: { you, say, ids, many } while a hunt is on; nothing when it is over, and then the team meets again. */
    match(l) { line = l; voice.clear(true); if (l) { voice.roster(l.ids); voice.hello(); lobby.team([]); } else { const c = back; back = null; if (c) gate.open({ mode: settings.mode, side: settings.side, team: c, mine: 1 }); else { voice.clear(); if (settings.side > 1) gate.open({ mode: settings.mode, side: settings.side }); } } paint(); },
    hello() { voice.hello(); } };
}
