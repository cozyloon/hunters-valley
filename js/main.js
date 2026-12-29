// Ties everything together: loading, the loop, the view through the hunter's eyes, sounds for what happens, and the screens.
import { makeYard } from './rules/yard.js';
import { makeSpace } from './rules/space.js';
import { makeHunt, B, DT, SLOTS } from './rules/hunt.js';
import { makeStage } from './stage.js';
import { makeDead } from './dead.js';
import { makeHands } from './hands.js';
import { makeFx } from './fx.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { endForge } from './forge.js';
import { makeLobby } from './lobby.js';
import { makeMenu } from './menu.js';
import { hunted } from './player.js';
import { settings, save } from './settings.js';
import { U } from './gfx.js';
import { clamp, lerp, damp, smooth, wrapPi } from './math.js';

const $ = s => document.querySelector(s), args = new URLSearchParams(location.search), rest = () => new Promise(r => setTimeout(r, 0)), body = document.body, load = $('#load');
const progress = p => { load.querySelector('.bar i').style.transform = `scaleX(${p})`; }, screen = k => { body.dataset.screen = k; mode = k; if (k !== 'load' && k !== 'pause') sound.music(k === 'title' ? 'menu' : 'yard'); };
let mode = 'load', H, S, me = null, open = null;

const D = await (await fetch('data/hunt.json')).json(), yard = makeYard(), space = makeSpace(yard);
const sound = makeAudio(), heard = sound.make(), hands = makeHands(); let dead = null, lobby = null; await rest(); let stage; try { stage = await makeStage($('#view'), { early: (scene, q) => { dead = makeDead(scene, q, yard.dead.length); lobby = makeLobby(scene, space, q); lobby.wear(settings.hunter); }, want: args.get('q') || settings.quality, yard, space, progress, onTier: () => {} }); } catch (e) { console.error(e); load.querySelector('p').textContent = 'This device could not start the 3D picture. Try another browser, or turn on hardware acceleration.'; throw e; }
const { scene, camera } = stage; hands.join(scene, camera); progress(0.7); await rest();
const fx = makeFx(scene, space, stage.built);

// --- the things that can be taken ---
const finds = new Map(); { const { THREE, mat, Mesh3 } = await import('./gfx.js'), m = mat({ vertexColors: true, roughness: 0.7 }, { key: 'find', fColor: 'diffuseColor.rgb *= .7 + .6*texture2D(uNoise, vW.xz*3. + vW.y*2.).r;', fGlow: 'totalEmissiveRadiance += vec3(.5,.28,.08)*(.10 + .08*sin(uTime*2.6));' }), a = new Mesh3(), b = new Mesh3(); a.paint(0.34, 0.24, 0.14).box(0, 0.06, 0, 0.26, 0.12, 0.17).paint(0.2, 0.14, 0.08).box(0, 0.125, 0, 0.27, 0.02, 0.18); for (let i = 0; i < 6; i++) a.paint(0.62, 0.42, 0.17).tube([[-0.09 + i * 0.035, 0.13, 0.02, 0.008], [-0.09 + i * 0.035, 0.19, 0.02, 0.008], [-0.09 + i * 0.035, 0.205, 0.02, 0.003]], 7, { cap: true }); b.paint(0.7, 0.65, 0.54).tube([[-0.07, 0.05, 0, 0.045], [0.07, 0.05, 0, 0.045]], 12, { cap: true }).paint(0.5, 0.42, 0.26).lathe([[0.001, 0.05], [0.05, 0.05], [0.05, 0], [0.001, 0]], 14, new THREE.Matrix4().makeTranslation(0.02, 0, 0.11)); const G = { rounds: a.build(), aid: b.build() }; for (const [id, f] of yard.finds.entries()) { const o = new THREE.Mesh(G[f.k], m); o.position.set(f.x, f.y, f.z); o.rotation.y = id * 1.3; o.castShadow = true; scene.add(o); finds.set(id, o); } }

// --- the view ---
const view = { yaw: 0, pitch: 0, kick: 0, kv: 0, side: 0, eye: 0, x: 0, y: 0, z: 0, land: 0, lv: 0, shake: 0, roll: 0, fall: 0, turnX: 0, turnY: 0, ahead: 9, back: 0 }, input = makeInput($('#view'), $('#pad'), { kind: k => { body.dataset.input = k; }, perf: () => { settings.perf = !settings.perf; save(); $('#perf').hidden = !settings.perf; }, pause, free: () => { if (mode === 'play') pause(true); }, next: () => turnTo((me.act === 'stow' ? me.next : me.slot) + 1) }); body.dataset.input = input.kind; $('#perf').hidden = !settings.perf;
const turnTo = i => input.tap([B.ONE, B.TWO, B.THREE][(i + 3) % 3]);
let time = 0, left = 0, last = 0, was = null, ended = 0, sinceNote = 0; const old = new Map();

function newHunt(withMe) {
  dead.clear(); old.clear(); H = makeHunt({ yard, space, D, seed: args.has('seed') ? +args.get('seed') : Math.random() * 1e9 | 0 }); S = H.S; for (const o of finds.values()) o.visible = true; me = withMe ? H.addMan() : null; was = null; ended = 0; if (me) { view.yaw = me.yaw; view.pitch = 0; view.fall = 0; view.kick = view.kv = 0; view.eye = H.eye(me); input.reset(); bars(true); note(input.kind === 'touch' ? 'Drag to look. The dead hear you.' : 'The dead hear you. Crouch with C to stay quiet.', 6); } remember();
}
const remember = () => { was = me && { x: me.x, y: me.y, z: me.z }; for (const o of S.dead) { const p = old.get(o.id) || {}; p.x = o.x; p.y = o.y; p.z = o.z; p.yaw = o.yaw; old.set(o.id, p); } };
/** How much stands between the ear and a sound. */
const hush = e => (me && !space.sees(view.x, view.y, view.z, e.x, e.y, e.z) ? 0.65 : 0);

function happened(e) {
  const at = e.x !== undefined ? { x: e.x, y: e.y ?? 1, z: e.z } : null, P = sound.play, mine = e.i === 0;
  switch (e.k) {
    case 'shot': { const g = D.guns[e.gun], big = e.gun === 'rifle'; P(e.gun, { v: big ? 1 : 0.9, echo: 1 }); view.kv += g.kick * 26 * (0.65 + 0.35 * (1 - me.aim)); view.side += (Math.random() - 0.5) * g.kick * 0.006; view.shake = settings.calm ? 0 : big ? 0.5 : 0.4; hands.kick(big ? 26 : 30); flash = { big }; break; }
    case 'cycle': P('lever', { v: 0.55, wait: 0.07 }); eject = 0.38; break; case 'dry': P('dry', { v: 0.7 }); break; case 'open': P(e.gun === 'rifle' ? 'pick' : 'cock', { v: 0.6 }); break; case 'insert': P('insert', { v: 0.65 }); break; case 'draw': P(e.slot === 2 ? 'swing' : 'cock', { v: 0.35 }); break;
    case 'step': P({ earth: 'earth', gravel: 'gravel', wood: 'woodstep', stone: 'stonestep', plaster: 'stonestep', metal: 'stonestep' }[e.on] || 'earth', { v: { walk: 0.3, sprint: 0.52, crouch: 0.1 }[e.v], pan: (step ^= 1) ? 0.12 : -0.12 }); break;
    case 'jump': P('swing', { v: 0.12, rate: 0.7 }); break; case 'land': P(e.on === 'wood' ? 'woodstep' : 'earth', { v: clamp(e.v * 0.12, 0.2, 0.8) }); view.lv -= clamp(e.v * 0.22, 0.2, 2); hands.land(clamp(e.v * 0.6, 0.6, 5)); break; case 'swing': P('swing', { v: e.v ? 0.6 : 0.45, rate: e.v ? 0.75 : 1.1, wait: e.v ? 0.35 : 0.08 }); break;
    case 'mark': fx.hit(e); P({ stone: 'mStone', metal: 'mStone', plaster: 'mStone', wood: 'mWood', earth: 'mEarth' }[e.m] || 'mEarth', { at, v: e.how === 'shot' ? 0.9 : 0.6, near: 3, wait: e.how === 'shot' ? Math.hypot(e.x - view.x, e.z - view.z) / 340 : 0 }); break;
    case 'wound': fx.blood(e); P(e.zone === 'head' ? 'skull' : 'flesh', { at, v: 1, near: 4 }); if (e.kill) { P('die', { at, v: e.zone === 'head' ? 0.25 : 0.7, near: 4, rate: 0.8 + (e.id % 5) * 0.09 }); P('thud', { at: { ...at, y: 0 }, v: 0.8, near: 3, wait: 0.55 }); } tick(e); break;
    case 'moan': P('moan', { at, v: e.v === 2 ? 0.75 : 0.5, near: 2.6, hush: hush(e), rate: 0.86 + (e.id % 7) * 0.05 }); break; case 'roar': P('roar', { at, v: 0.95, near: 3.4, hush: hush(e), echo: 0.4, rate: 0.9 + (e.id % 5) * 0.06 }); break; case 'lunge': P('lunge', { at, v: 0.85, near: 2.6 }); break; case 'miss': P('swing', { at, v: 0.8, near: 2 }); break;
    case 'hurt': { if (me.hp > 0) P('hurt', { v: 0.8 }); P('flesh', { v: 0.6 }); red = Math.min(1, red + 0.75); const a = Math.atan2(-(e.x - me.x), -(e.z - me.z)) - view.yaw; view.side += Math.sin(a) * 0.05; view.roll += (Math.sin(a) > 0 ? 1 : -1) * 0.05; view.kv += 12; $('#hurt').style.setProperty('--a', `${-a}rad`); bars(); buzz(60); break; }
    case 'aid': P('bandage', { v: 0.5 }); break; case 'healed': bars(); note('Bandaged'); break; case 'find': finds.get(e.id).visible = false; P('pick', { v: 0.7 }); note(e.what === 'aid' ? 'Took a bandage' : 'Took ammunition'); break; case 'full': note(me.near ? 'You can carry no more' : me.aid ? 'You are not hurt' : 'No bandages left'); break; case 'fell': P('scream', { v: 1, echo: 0.6 }); P('thud', { v: 0.9, wait: 0.9 }); break;
  }
}
let flash = null, eject = 0, step = 0, red = 0, mark = 0; const buzz = n => { try { if (input.kind === 'touch') navigator.vibrate?.(n); } catch { /* not on this phone */ } };
const tick = e => { mark = e.kill ? 1 : 0.6; $('#cross').dataset.hit = e.kill ? 'kill' : 'hit'; };

/** A little help on touch screens: the view slows down over one of the dead and leans towards it. */
function help(turn) { if (!settings.help || input.kind !== 'touch' || !me.alive || me.slot > 1) return 1; let best = 0.13, bx = 0, by = 0; for (const o of S.dead) { if (o.st === 'gone') continue; const h = H.headOf(o), dx = o.x - view.x, dz = o.z - view.z, d = Math.hypot(dx, dz); if (d > 30 || d < 0.8) continue; const a = wrapPi(Math.atan2(-dx, -dz) - view.yaw), p = clamp(view.pitch, Math.atan2(o.y + 1.05 - view.y, d), Math.atan2(h[1] - view.y, d)) - view.pitch, off = Math.hypot(a, p); if (off < best && space.sees(view.x, view.y, view.z, h[0], h[1], h[2])) { best = off; bx = a; by = p; } } if (best >= 0.13) return 1; if (turn || input.T.stick) { const k = (me.aim > 0.4 ? 0.075 : 0.035) * (1 - best / 0.13 * 0.5); view.yaw += bx * k; view.pitch += by * k * 0.6; } return 0.58; }

function look(dt) {
  const [lx, ly] = input.look(), w = input.wheel(); if (w && me.alive) turnTo((me.act === 'stow' ? me.next : me.slot) + w); if (!me.alive) return; const k = 0.0021 * settings.look * lerp(1, settings.aimLook * 0.75, me.aim) * help(lx || ly); view.turnX = lx * k; view.turnY = ly * k; view.yaw = wrapPi(view.yaw - lx * k); view.pitch = clamp(view.pitch - ly * k * (settings.invert ? -1 : 1), -1.45, 1.45);
}
/** Draws one picture. u: how far between the last two steps of the rules. */
function draw(dt, u) {
  time += dt; U.uTime.value = time; let carried = [], tgtLens = 62;
  if (me && mode !== 'title') {
    const px = was ? lerp(was.x, me.x, u) : me.x, py = was ? lerp(was.y, me.y, u) : me.y, pz = was ? lerp(was.z, me.z, u) : me.z, eye = D.hunter.eye + (D.hunter.eyeLow - D.hunter.eye) * me.low; view.lv += (-190 * view.land - 20 * view.lv) * dt; view.land += view.lv * dt; view.kv += (-300 * view.kick - 26 * view.kv) * dt; const k0 = view.kick; view.kick += view.kv * dt; view.pitch = clamp(view.pitch + (view.kick > k0 ? (view.kick - k0) * 0.004 : 0), -1.45, 1.45); view.side *= Math.exp(-9 * dt); view.roll *= Math.exp(-6 * dt); view.shake *= Math.exp(-14 * dt);
    view.eye = damp(view.eye || eye, eye, 14, dt); view.fall = damp(view.fall, me.alive ? 0 : 1, 3.2, dt); const f = view.fall, bob = hands.S.bob, sp = clamp(me.speed / 5.7) * (me.ground ? 1 : 0) * (1 - me.aim * 0.8) * (settings.calm ? 0 : 1), sh = view.shake * 0.006;
    view.x = px; view.y = py + lerp(view.eye, 0.28, f) + view.land * 0.06 - Math.abs(Math.cos(bob)) * 0.035 * sp; view.z = pz; camera.position.set(px + Math.cos(view.yaw) * Math.sin(bob) * 0.018 * sp, view.y, pz - Math.sin(view.yaw) * Math.sin(bob) * 0.018 * sp); camera.rotation.set(view.pitch + view.kick * 0.017 + (Math.random() - 0.5) * sh, view.yaw + view.side + (Math.random() - 0.5) * sh, view.roll + Math.sin(bob) * 0.004 * sp + f * 1.15, 'YXZ'); camera.updateMatrixWorld();
    const dx = -Math.sin(view.yaw) * Math.cos(view.pitch), dy = Math.sin(view.pitch), dz = -Math.cos(view.yaw) * Math.cos(view.pitch), w = space.ray(px, view.y, pz, dx, dy, dz, 1.2); hands.update(me, D, dt, view.turnX, view.turnY, w ? w.t : 9); view.turnX = view.turnY = 0; tgtLens = lerp(settings.calm ? 62 : 62 + hands.S.run * 4, hands.lens(me.slot), hands.S.aim);
    if (flash) { fx.shot(hands.tip, dx, dy, dz, flash.big); flash = null; } if (eject > 0 && (eject -= dt) <= 0) fx.eject(hands.port, view.yaw); hands.root.visible = true;
  } else { hands.root.visible = false; tgtLens = lobby.frame(camera, dt, innerWidth / innerHeight); view.x = camera.position.x; view.y = camera.position.y; view.z = camera.position.z; view.yaw = 0; carried.push(...lobby.lamps); }
  lobby.show(!(me && mode !== 'title'));
  stage.zoom(tgtLens, !(me && mode !== 'title')); for (const o of S.dead) { const p = old.get(o.id) || o, f = dead.pose(o, lerp(p.x, o.x, u), lerp(p.y, o.y, u), lerp(p.z, o.z, u), p.yaw + wrapPi(o.yaw - p.yaw) * u, dt, camera.position); if (f.flame && f.root.visible) { const out = o.st === 'gone' ? Math.max(0, 1 - o.t / 420) : 1; if (out > 0) { fx.flame(f.flame, dt * out); carried.push({ x: f.flame.x, y: f.flame.y + 0.1, z: f.flame.z, p: 0.95 * out }); } } }
  for (const c of fx.update(dt)) sound.play('case', { at: c, v: 0.22, near: 1.2 }); stage.place.lamps(view.x, view.z, time, carried); stage.sky.follow(view.x, view.z, view.yaw); const low = me && me.alive ? clamp((55 - me.hp) / 45) : 0; sound.listen(camera.position, view.yaw, dt, mode === 'play' ? low : 0); red = Math.max(0, red - dt * 1.5); if (stage.post) stage.post.C.hurt.value = Math.max(red * 0.5, low * 0.45); stage.render();
}

// --- what is written on the screen ---
function bars(anew) { const el = $('#bars'); if (anew || !el.children.length) el.innerHTML = D.hunter.bars.map(v => `<b style="flex:${v}"><i></i></b>`).join(''); [...el.children].forEach((b, i) => { b.firstChild.style.transform = `scaleX(${me.bars[i] / D.hunter.bars[i]})`; b.classList.toggle('none', me.bars[i] <= 0); }); }
function note(t, s = 2.4) { const n = $('#note'); n.textContent = t; n.classList.add('on'); sinceNote = s; }
const shown = {}; const put = (k, v, f) => { if (shown[k] !== v) { shown[k] = v; f(v); } };
function hud(dt) {
  const g = SLOTS[me.slot], gun = D.guns[g], own = me.guns[g]; put('gun', g, () => { $('#gun').textContent = gun ? gun.name : D.knife.name; }); put('mag', gun ? own.mag : '', v => { $('#mag').textContent = v; }); put('spare', gun ? own.spare : '', v => { $('#spare').textContent = v === '' ? '' : '/ ' + v; }); put('aid', me.aid, v => { $('#aid').textContent = '+' + v; }); put('sta', Math.round(me.sta), v => { $('#stamina i').style.transform = `scaleX(${v / 100})`; $('#stamina').classList.toggle('on', v < 99); }); put('hp', Math.round(me.hp * 2), () => bars());
  const near = me.near && me.alive ? me.near.k : ''; put('near' + input.kind, near, v => { const t = v === 'aid' ? 'Bandage' : 'Ammunition'; $('#near').hidden = !v || input.kind === 'touch'; $('#near').textContent = v ? `E  Take ${t.toLowerCase()}` : ''; $('.take').hidden = !v; }); const n = S.dead.filter(o => o.st !== 'gone').length; put('n', n, v => { $('#left').textContent = v ? `${v} still walk` : 'The yard is quiet'; }); const T = input.T; put('aimOn', T.aim, v => $('.aim').classList.toggle('held', v)); put('lowOn', T.low, v => $('.crouch').classList.toggle('held', v));
  const spread = gun ? (gun.hip + gun.moving * Math.min(1, me.speed / 4)) * (1 - me.aim) : 0, c = $('#cross'); put('cross', me.alive && me.aim < 0.6 && !me.sprint && me.act !== 'load' && me.act !== 'aid', v => c.classList.toggle('off', !v)); put('wide', Math.round(6 + spread * 7), v => c.style.setProperty('--g', v + 'px')); put('dot', !gun, v => c.classList.toggle('dot', v)); if (mark > 0 && (mark -= dt * 2.4) <= 0) delete c.dataset.hit; if (sinceNote > 0 && (sinceNote -= dt) <= 0) $('#note').classList.remove('on');
}
let slow = [], shownAt = 0; function perf(ms, work) { slow.push(ms); if (slow.length > 240) slow.shift(); if (!settings.perf || performance.now() - shownAt < 400) return; shownAt = performance.now(); const a = [...slow].sort((x, y) => x - y), av = a.reduce((x, y) => x + y, 0) / a.length; $('#perf').textContent = `${(1000 / av).toFixed(0)} fps   ${av.toFixed(1)} ms, slowest 1% ${a[Math.floor(a.length * 0.99)].toFixed(1)}\nwork ${work.toFixed(1)} ms   ${stage.info.calls} draws   ${(stage.info.tris / 1000).toFixed(0)}k triangles\n${stage.q.name}${stage.auto ? ' (auto)' : ''}   ${stage.size.join(' x ')}${performance.memory ? `   ${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : ''}`; }

// --- screens ---
function begin() { sound.wake(); full(); newHunt(true); screen('play'); input.start(true); if (input.kind === 'keys') input.lock(); left = 0; }
function pause(free) { if (open) { close(); return; } if (mode === 'play') { screen('pause'); input.start(false); } else if (mode === 'pause' && free !== true) resume(); }
function resume() { screen('play'); input.start(true); if (input.kind === 'keys') input.lock(); }
function leave() { newHunt(false); screen('title'); menu.go('hunt'); input.start(false); }
let home = 0; function finish(won) { clearTimeout(home); if (!won) home = setTimeout(() => { if (mode === 'end') leave(); }, 9000); hunted({ hunts: 1, cleared: won ? 1 : 0, kills: me.kills, heads: me.heads, fired: me.fired, hits: Math.min(me.hits, me.fired), best: won ? Math.round(S.t / 60) : 0 }); menu.record(); screen('end'); input.start(false); $('#verdict').textContent = won ? 'The yard is quiet' : 'You joined them'; $('#words').textContent = won ? 'Every one of them lies still again.' : 'By morning there is one more grave in Sohon Ela.'; const t = Math.round(S.t / 60), rows = [['Put to rest', `${me.kills} of ${yard.dead.length}`], ['Shots to the head', me.heads], ['Shots that hit', me.fired ? Math.round(Math.min(1, me.hits / me.fired) * 100) + '%' : '-'], ['Time', `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`]]; $('#tally').innerHTML = rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); }
function show(k) { open = k; $('#' + k).classList.add('open'); if (k === 'set') form(); } function close() { if (open) $('#' + open).classList.remove('open'); open = null; }
const full = () => { if (matchMedia('(pointer:coarse)').matches && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => window.screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); };
function form() {
  const rows = [['quality', 'Picture quality', [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]], ['look', 'Look speed', 0.3, 2.5], ['aimLook', 'Look speed while aiming', 0.3, 1.5], ['invert', 'Look up and down reversed'], ['hold', 'Hold the key to crouch'], ['help', 'Aim help on touch screens'], ['calm', 'Less camera movement'], ['saver', 'Save battery (30 pictures a second)'], ['sound', 'Sound'], ['sfx', 'Effects volume', 0, 1], ['ambient', 'Insects and birds', 0, 1], ['music', 'Music volume', 0, 1], ['perf', 'Show performance numbers']];
  $('#form').innerHTML = rows.map(([k, t, a, b]) => `<label><span>${t}</span>${Array.isArray(a) ? `<select name="${k}">${a.map(([v, n]) => `<option value="${v}"${settings[k] === v ? ' selected' : ''}>${n}</option>`).join('')}</select>` : a !== undefined ? `<input type="range" name="${k}" min="${a}" max="${b}" step="0.05" value="${settings[k]}">` : `<input type="checkbox" name="${k}"${settings[k] ? ' checked' : ''}>`}</label>`).join('');
}
$('#form').addEventListener('input', e => { const t = e.target; settings[t.name] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value; save(); if (t.name === 'quality') stage.choose(t.value); sound.level(); $('#perf').hidden = !settings.perf; }); $('#form').addEventListener('submit', e => e.preventDefault());
const menu = makeMenu({ lobby, D, begin, click: () => { sound.wake(); sound.play('cock', { v: 0.12 }); }, show, look: dx => { lobby.S.turn += dx * 0.008; } });
$('#more').onclick = begin; $('#again').onclick = begin; $('#on').onclick = resume; $('#quit').onclick = $('#home').onclick = leave; document.querySelectorAll('[data-open]').forEach(b => { b.onclick = () => { sound.wake(); show(b.dataset.open); }; }); document.querySelectorAll('[data-close]').forEach(b => { b.onclick = close; });
for (const k of ['pointerdown', 'touchend', 'keydown']) addEventListener(k, () => { if (mode !== 'load') sound.wake(); }, { passive: true }); addEventListener('resize', () => stage.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(true); sound.sleep(true); } else { sound.sleep(false); last = 0; } });

// --- the loop ---
let drawn = 0; function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; if (settings.saver && now - drawn < 30) return; const ms = last ? now - last : 16.7; last = drawn = now; const dt = Math.min(0.1, ms / 1000), t0 = performance.now(); advance(dt); perf(ms, performance.now() - t0); stage.gov.frame(ms, stage.auto && !settings.saver && mode !== 'load');
}
function advance(dt) {
  const run = mode === 'play' || mode === 'title' || mode === 'end'; if (mode === 'play') look(dt); if (run) { left += dt; while (left >= DT) { left -= DT; remember(); const i = me && (mode === 'play' && !script ? { ...input.read(), yaw: view.yaw, pitch: view.pitch } : script ? script(me, S) : { mx: 0, mz: 0, b: 0, yaw: view.yaw, pitch: view.pitch }); if (script && i) { view.yaw = i.yaw; view.pitch = i.pitch; } H.step(me ? [i] : []); if (mode !== 'title') for (const e of S.ev) happened(e); } if (mode === 'play') { hud(dt); if (S.over && (ended += dt) > (S.over === 'won' ? 2.6 : 3.2)) finish(S.over === 'won'); } }
  draw(run ? dt : 0, clamp(left / DT));
}
let script = null;
newHunt(false); for (const k of ['villager', 'cutter', 'torch']) dead.pose(S.dead.find(o => o.kind === k), 0, 0, 0, 0, 0.016, { x: 0, z: 0 }); progress(0.75); await rest(); const warm = stage.warm(); let parts = 0; const part = () => progress(0.75 + ++parts * 0.05); await Promise.all([warm, dead.ready, hands.ready, heard, lobby.ready].map(p => p.then(part))); progress(1); await rest(); draw(0.016, 1); screen('title'); load.classList.add('gone'); setTimeout(() => load.remove(), 900); requestAnimationFrame(frame); menu.start(); (async () => { for (let i = 0; i < 6; i++) await lobby.prepare(i); endForge(); })();
window.sd = { menu, lobby, stage, dead, hands, fx, sound, input, view, settings, yard, space, D, get H() { return H; }, get S() { return S; }, get me() { return me; }, get mode() { return mode; }, begin, advance, draw, set script(f) { script = f; }, note };
