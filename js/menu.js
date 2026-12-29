// The menu: the hunt, the hunters, their equipment, and the player's own record and account.
import { PEOPLE } from './people.js';
import { settings, save } from './settings.js';
import { player, asGuest, signIn, signOut, forget, rename, refresh } from './player.js';
import { canGoogle, googleButton, firstName } from './account.js';
import { makeCrowd } from './crowd.js';
import { isGuestName } from './name.js';

const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
export function makeMenu({ lobby, D, begin, click, look }) {
  const title = $('#title'), entry = $('#entry'), R = D.guns.rifle, V = D.guns.revolver, K = D.knife, best = { damage: 140, range: 60, pace: 1.6, speed: 450, hold: 14 };
  const gear = [
    { name: R.name, text: 'Reaches across the whole yard. Slow between shots, and everything that walks will hear it.', rows: [['Damage', R.damage, best.damage], ['Full damage to', R.full, best.range, ' m'], ['Shots a second', +(1 / R.cycle).toFixed(1), best.pace], ['Bullet speed', R.speed, best.speed, ' m/s'], ['Holds', R.mag, best.hold]] },
    { name: V.name, text: 'Quick to draw and quick to fire. Weak beyond the length of a room or two.', rows: [['Damage', V.damage, best.damage], ['Full damage to', V.full, best.range, ' m'], ['Shots a second', +(1 / V.cycle).toFixed(1), best.pace], ['Bullet speed', V.speed, best.speed, ' m/s'], ['Holds', V.mag, best.hold]] },
    { name: K.name, text: 'Nearly silent. From behind, one cut is enough. The heavy cut takes time and strength.', rows: [['Cut', K.slash.damage, best.damage], ['Heavy cut', K.chop.damage, best.damage], ['Reach', K.chop.reach, 3, ' m']] },
  ];
  const list = (el, names, pick) => { el.innerHTML = names.map(([a, b]) => `<button role="radio" aria-checked="false"><span>${a}</span><i>${b}</i></button>`).join(''); [...el.children].forEach((b, i) => { b.onclick = () => { click(); pick(i); }; }); }, mark = (el, i) => [...el.children].forEach((b, j) => b.setAttribute('aria-checked', i === j));
  list($('#roster'), PEOPLE.map(p => [p.name, p.trade]), hunter); list($('#rack'), gear.map((g, i) => [g.name, i < 2 ? `${[R, V][i].mag} + ${[R, V][i].spare} rounds` : 'Always sharp']), weapon);
  $('#strip').innerHTML = [[R.name, `${R.mag} + ${R.spare}`], [V.name, `${V.mag} + ${V.spare}`], [K.name, 'Knife'], ['Bandages', D.hunter.aid]].map(([a, b]) => `<button>${a}<small>${b}</small></button>`).join(''); [...$('#strip').children].forEach((b, i) => { b.onclick = () => { click(); if (i < 3) { go('gear'); weapon(i); } }; });
  $('#pbars').innerHTML = D.hunter.bars.map(v => `<i style="flex:${v}"></i>`).join(''); $('#walkers').textContent = '18';
  function hunter(i) { i = PEOPLE[i] ? i : 0; settings.hunter = i; save(); lobby.wear(i); lobby.S.turn = 0; mark($('#roster'), i); const p = PEOPLE[i]; $('#pname').textContent = p.name; $('#ptrade').textContent = p.trade; $('#ptext').textContent = p.text; }
  function weapon(i) { lobby.S.gun = i; lobby.S.turn = 0; mark($('#rack'), i); const g = gear[i]; $('#gtext').textContent = g.text; $('#gstats').innerHTML = g.rows.map(([n, v, m, u = '']) => `<div><dt>${n}</dt><dd><u><i style="width:${Math.min(100, v / m * 100).toFixed(0)}%"></i></u></dd><dd>${v}${u}</dd></div>`).join(''); }
  function go(p) { title.dataset.page = lobby.S.page = p; lobby.S.turn = 0; $('#panel').scrollTop = 0; all('[data-tab]').forEach(b => b.dataset.tab === p ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); if (p === 'record') record(); }
  all('[data-tab]').forEach(b => { b.onclick = () => { click(); go(b.dataset.tab); }; }); $('#chip').onclick = () => { click(); go('record'); }; $('#go').onclick = begin;
  // turning the hunter or the gun by dragging the scene
  let drag = null; title.addEventListener('pointerdown', e => { if (!e.target.closest('button, #panel, header, a')) drag = e.clientX; }); addEventListener('pointermove', e => { if (drag !== null) { look(e.clientX - drag); drag = e.clientX; } }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { drag = null; });

  // --- who is playing ---
  const say = t => all('.gsay').forEach(p => { p.textContent = t; }); let sure = 0;
  function record() {
    const r = player.record, s = !!player.key; $('#chip').textContent = $('#rname').textContent = player.name; if (document.activeElement !== $('#myname')) $('#myname').value = player.name; $('#rsay').textContent = s ? 'Signed in with Google. Your record is saved to your account.' : canGoogle ? 'You play as a guest. Your record is only in this browser. Sign in to keep it on every device.' : 'You play as a guest. Your record is only in this browser.';
    $('#totals').innerHTML = [['Hunts', r.hunts], ['Yard cleared', r.cleared], ['Put to rest', r.kills], ['Shots to the head', r.heads], ['Shots that hit', r.fired ? Math.round(r.hits / r.fired * 100) + '%' : '-'], ['Quickest', r.best ? `${r.best / 60 | 0}:${String(r.best % 60).padStart(2, '0')}` : '-']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); $('#signout').hidden = !s; $('#forget').textContent = 'Delete my data'; sure = 0; const box = $('#panel .gbox'); box.hidden = s || !canGoogle; if (!box.hidden && title.dataset.page === 'record') google(box);
  }
  function google(box) { setTimeout(() => googleButton(box, async token => { say('Signing in'); try { const r = await signIn(token); entry.classList.remove('open'); go('record'); say(r.back ? `Welcome back, ${r.name}.` : 'You are signed in.'); if (isGuestName(r.name)) { const n = firstName(token); if (n) { $('#myname').value = n; say('You are signed in. Choose the name that others will see, then press Save.'); } } } catch { say('Signing in did not work. Please try again.'); } }).catch(() => say('Google cannot be reached. Check your connection, or a blocker in your browser.')), 0); }
  $('#asguest').onclick = () => { click(); asGuest(); entry.classList.remove('open'); say(''); }; $('#nameform').onsubmit = async e => { e.preventDefault(); $('#myname').blur(); try { say(await rename($('#myname').value) ? 'Name saved.' : 'Please use letters or numbers.'); } catch { say('The server cannot be reached. Please try again.'); } record(); };
  $('#signout').onclick = async () => { click(); await signOut(); record(); say('You are signed out.'); ask(); }; $('#forget').onclick = async () => { click(); if (!sure) { sure = 1; $('#forget').textContent = 'Press again to delete everything'; return; } try { await forget(); record(); say('Everything has been deleted.'); ask(); } catch { say('The server cannot be reached. Nothing was deleted.'); } };
  function ask() { if (canGoogle && !player.entered) { entry.classList.add('open'); google($('#entry .gbox')); } }
  makeCrowd(r => { const e = $('#crowd'); e.hidden = !r || !r.online; if (!e.hidden) e.textContent = r.online < 2 ? 'Only you are online' : `${r.online} hunters online`; }).start();
  hunter(settings.hunter); weapon(0); go('hunt'); record(); return { go, hunter, weapon, record, start() { ask(); refresh().then(record).catch(() => {}); } };
}
