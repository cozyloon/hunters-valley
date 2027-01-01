// The other hunters in the valley: their bodies, what they hold, and the names over the heads of one's own team.
import { THREE } from './gfx.js';
import { makeFigure, fresh, live, arms as settleArms, BAR, CAN } from './figure.js';
import { carry, ladderOf, makeBandage, THROWN, wind } from './empty.js';
import { limb, follow } from './dead.js';
import { SURE as sure, forget } from './feet.js';
import { makeFall } from './fall.js';
import { PEOPLE } from './people.js';
import { fingers } from './real.js';
import { beetle, restless } from './beetles.js';
import { settingModel } from './traps.js';
import { bladeModel } from './blades.js';
const SMALL = new Set(['revolver', 'heavy']), STANDS = 24; // so near their feet are put down on the ground one by one
/** lobby: has the bodies and the guns already. tags: where the names are written. */
export function makeOthers(scene, lobby, tags, arms = {}, space = null, lay = 2.2, rails = null) {
  const root = new THREE.Group(), v = new THREE.Vector3(), q = new THREE.Quaternion(); scene.add(root); let L = [], weight = null; const blows = new Map(), boom = { x: 0, z: 0, t: -1e9 };
  /** The way somebody was thrown who has just fallen, from the last thing that struck them. */
  function blow(o, i) { const b = blows.get(i), now = performance.now(); if (now - boom.t < 900) return { x: o.x - boom.x, z: o.z - boom.z, k: 3, n: 1 }; if (b && now - b.t < 1500) return b; return { x: Math.sin(o.yaw), z: Math.cos(o.yaw), k: o.burn ? 4 : 0, n: 0.5, h: 1.2 }; }
  function clear() { blows.clear(); for (const f of L) if (f) { f.rag?.free(); f.wrap?.free(); root.remove(f.root); f.mesh.skeleton.dispose(); f.own?.dispose(); f.tag.remove(); } L = []; }
  /** Fire blackens whoever lies in it. Each has a skin of their own for that, made when it is first needed. */
  function sooty(f, o, dt) { const R = lobby.body(f.who).M, to = o.ash ? 1 : !o.alive && o.burn > 0 ? 0.95 : o.alive && f.char > 0.35 ? 0.35 : f.char || 0; if (!f.char && !to) return; if (!f.own || f.of !== R) { f.own?.dispose(); f.of = R; f.own = R.clone(); f.own.onBeforeCompile = R.onBeforeCompile; f.own.customProgramCacheKey = R.customProgramCacheKey; f.mesh.material = f.own; } f.char = f.seen === undefined && o.ash ? 1 : (f.char || 0) + Math.max(-dt * 2, Math.min(dt / (o.ash ? 5 : 45), to - (f.char || 0))); const k = f.char; f.own.color.setRGB(1 - 0.86 * k, 1 - 0.885 * k, 1 - 0.9 * k); }
  /** What is in the hands beside a gun: whatever is about to be thrown, and a bandage that is wound on and then stays. */
  function busy(f, o) {
    const k = f.f.steps && (o.act === 'toss' && o.at < 0.24 ? 'toss' : o.act === 'hurl' && o.at < 0.4 && THROWN[o.bomb] ? o.bomb : ''); if (f.load && f.load.k !== k) { f.root.remove(f.load.o); f.load = null; } if (k && !f.load && (k === 'toss' || lobby.guns[k])) { f.load = { k, o: k === 'toss' ? bladeModel() : lobby.guns[k].clone(true) }; f.load.o.scale.setScalar(1); f.load.o.visible = true; f.root.add(f.load.o); }
    if (f.load) { const t = THROWN[k], u = o.at * (k === 'toss' ? 1 : 0.6); carry(f.load.o, t, f.bones[10], t.grip ? CAN : BAR[1], -0.55 * Math.min(1, u / 0.16)); }
    const on = f.f.steps && o.alive && (o.act === 'aid' || o.act === 'bind'); if (on && !f.wrap) { f.wrap = makeBandage(); f.root.add(f.wrap.o); } if (f.wrap) { f.wrap.o.visible = o.alive; if (o.alive) wind(f.wrap, on ? f.f.bound || 0 : f.wrap.k, on, f.bones[6], f.bones[7], f.bones[10], CAN); }
  }
  return {
    clear, set weight(w) { weight = w; },
    /** Somebody was struck, or something went off. */
    struck(i, e) { const o = L[i]; if (o) blows.set(i, { x: e.dx, z: e.dz, h: e.y - (o.root.position.y || e.y - 1.2), k: e.zone === 'head' ? 1 : e.zone === 'legs' || e.zone === 'leg' ? 2 : 0, head: e.zone === 'head', n: e.how === 'shot' ? 1.1 : 0.7, t: performance.now() }); }, boom(x, z) { boom.x = x; boom.z = z; boom.t = performance.now(); },
    get list() { return L; },
    /** men: from the rules. seats: names and characters. Resolves when every body is there. */
    async cast(men, seats, team, you) {
      clear(); L = men.map((o, i) => { const who = PEOPLE[seats[i].who] ? seats[i].who : 0, f = { ...makeFigure(lobby.material, lobby.body(who).g), f: fresh(), who, guns: {}, held: null, mate: seats[i].team === team && i !== you, tag: document.createElement('span') }; f.tag.textContent = seats[i].name; f.tag.hidden = true; tags.append(f.tag); f.root.visible = false; root.add(f.root); return f; });
      const mine = L; await Promise.all(mine.map(f => lobby.body(f.who).wait)); if (L !== mine) return; /* the hunt was left meanwhile */ for (const f of L) { const b = lobby.body(f.who); f.mesh.material = b.M; f.f.steps = b.real; }
    },
    /** own: whose eyes one looks through, so that body is not drawn, or -1. mark(i): 0, 1 microphone on, 2 talking. */
    update(men, own, dt, camera, far, mark = () => 0) {
      const w = innerWidth, h = innerHeight; for (const [i, f] of L.entries()) {
        const o = men[i], d = Math.hypot(o.x - camera.position.x, o.z - camera.position.z), on = i !== own && o.shown && !o.away && d < far; f.root.visible = on; f.tag.hidden = true; if (o.away || i === own) continue; if (on) { sooty(f, o, dt); f.seen = 1; }
        if (on) { const key = o.slots[o.slot]; if (f.held !== key) { if (f.guns[f.held]) f.guns[f.held].visible = false; f.held = key; if (!f.guns[key] && lobby.guns[key]) { const g = f.guns[key] = lobby.guns[key].clone(true); g.scale.setScalar(1); f.root.add(g); } if (f.guns[key]) f.guns[key].visible = true; } if (!o.alive && space && o.away !== true) { const g = f.guns[key]; if (!f.rag) { const fresh = f.up; if (!fresh) { live(f.f, f.bones, { ...o, alive: true }, g, 0, 0.016); f.root.position.set(o.x, o.y, o.z); f.root.rotation.set(0, o.yaw + Math.PI, 0); } f.rag = makeFall({ root: f.root, B: f.bones, o: { id: i * 97 + 11 + (f.falls = (f.falls || 0) + 1), yaw: o.yaw, sp: o.speed || 0, t: fresh ? 0 : 300, fall: blow(o, i) }, tool: null, space, limb, follow, weight, tie: { x: o.x, z: o.z } }); } if (g) g.visible = false; f.up = false; f.f.fall = 1; const w = f.rag.still; f.rag.step(dt); if (!w || !f.rag.still) { if (f.f.steps) settleArms(f.f, f.bones, dt); fingers(f.mesh, f.f); f.root.updateMatrixWorld(); } } else { if (f.rag) { f.rag.free(); f.rag = null; f.f.fall = 0; } f.up = o.alive; const near = space && sure && d * camera.fov < STANDS * 70; if (!near && f.f.floor) forget(f.f); f.f.floor = near ? space.floor : null; f.f.rail = o.ladder ? o.ladder.y1 !== undefined ? o.ladder : ladderOf(rails, o.x, o.z) : null; const r = live(f.f, f.bones, o, f.guns[key], key === 'knife' || arms[key] ? 2 : key === 'bow' ? 3 : SMALL.has(key) ? 1 : 0, dt); fingers(f.mesh, f.f); { const k = o.act === 'hurl' && o.at < 0.4 && (o.bomb === 'spy' || o.bomb === 'ember') ? o.bomb : ''; if (f.pet && f.pet.k !== k) { f.root.remove(f.pet.o); f.pet = null; } if (k && !f.pet) { f.pet = { k, o: new THREE.Group(), b: beetle(k, true) }; f.pet.o.add(f.pet.b); f.root.add(f.pet.o); } if (f.pet) { restless(f.pet.b, performance.now() * 0.001 + i); f.pet.o.position.copy(f.bones[10].position).add(v.set(0.02, 0.05, 0.09)); f.pet.o.rotation.y = Math.PI; } } busy(f, o); f.root.position.set(o.x, o.y + r.lift, o.z); f.root.rotation.set(0, o.yaw + Math.PI, 0); if (r.tip) f.root.rotateZ(r.tip); f.root.updateMatrixWorld(); } } else f.up = false;
        { /* whoever sets a trap has it before them on the ground */ const k = on && o.alive && o.act === 'lay' && o.trap || ''; if (f.trap && f.trap.k !== k) { f.root.remove(f.trap.o); f.trap = null; } if (k && !f.trap) { f.trap = { k, ...settingModel(k) }; f.trap.o.rotation.y = Math.PI; f.root.add(f.trap.o); } if (f.trap) { const u = Math.min(1, o.at / lay); f.trap.pose(u); f.trap.o.position.set(0, 0.01, 0.5 + 0.35 * Math.max(0, u - 0.75) * 4); f.trap.o.updateMatrixWorld(); } }
        if (!f.mate) continue; v.set(o.x, o.y + (o.alive ? 2.02 - 0.55 * o.low : 0.7), o.z).project(camera); if (v.z > 1 || Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.94) continue; const t = f.tag, k = mark(i); t.hidden = false; t.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%, -100%)`; const c = (o.down ? o.burn > 0 ? 'down burns ' : 'down ' : !o.alive ? 'dead ' : '') + (k === 2 ? 'talks' : ''); if (t.className !== c) t.className = c; const far2 = d > 25 ? ` ${Math.round(d / 5) * 5} m` : ''; if (f.said !== far2) { f.said = far2; t.dataset.far = far2; }
      }
    },
    /** The end of the barrel, for flame and smoke. */
    muzzle(i) { const f = L[i], g = f && f.root.visible && f.guns[f.held]; return g ? g.localToWorld(v.set(0, 0.031, g.userData.long || -0.4)) : null; },
    /** Whoever was shot jumps no further: a raised one stands again at once. */
    stand(i) { if (L[i]) L[i].f.fall = 0; },
  };
}
