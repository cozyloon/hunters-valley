// The other hunters in the valley: their bodies, what they hold, and the names over the heads of one's own team.
import { THREE } from './gfx.js';
import { makeFigure, fresh, live } from './figure.js';
import { PEOPLE } from './people.js';
import { fingers } from './real.js';
const SMALL = new Set(['revolver', 'heavy']);
/** lobby: has the bodies and the guns already. tags: where the names are written. */
export function makeOthers(scene, lobby, tags, arms = {}) {
  const root = new THREE.Group(), v = new THREE.Vector3(), q = new THREE.Quaternion(); scene.add(root); let L = [];
  function clear() { for (const f of L) if (f) { root.remove(f.root); f.mesh.skeleton.dispose(); f.tag.remove(); } L = []; }
  return {
    clear, get list() { return L; },
    /** men: from the rules. seats: names and characters. Resolves when every body is there. */
    async cast(men, seats, team, you) {
      clear(); L = men.map((o, i) => { const who = PEOPLE[seats[i].who] ? seats[i].who : 0, f = { ...makeFigure(lobby.material, lobby.body(who).g), f: fresh(), who, guns: {}, held: null, mate: seats[i].team === team && i !== you, tag: document.createElement('span') }; f.tag.textContent = seats[i].name; f.tag.hidden = true; tags.append(f.tag); f.root.visible = false; root.add(f.root); return f; });
      await Promise.all(L.map(f => lobby.body(f.who).wait)); for (const f of L) { const b = lobby.body(f.who); f.mesh.material = b.M; f.f.steps = b.real; }
    },
    /** own: whose eyes one looks through, so that body is not drawn, or -1. mark(i): 0, 1 microphone on, 2 talking. */
    update(men, own, dt, camera, far, mark = () => 0) {
      const w = innerWidth, h = innerHeight; for (const [i, f] of L.entries()) {
        const o = men[i], d = Math.hypot(o.x - camera.position.x, o.z - camera.position.z), on = i !== own && o.shown && !o.away && d < far; f.root.visible = on; f.tag.hidden = true; if (o.away || i === own) continue;
        if (on) { const key = o.slots[o.slot]; if (f.held !== key) { if (f.guns[f.held]) f.guns[f.held].visible = false; f.held = key; if (!f.guns[key] && lobby.guns[key]) { const g = f.guns[key] = lobby.guns[key].clone(true); g.scale.setScalar(1); f.root.add(g); } if (f.guns[key]) f.guns[key].visible = true; } const r = live(f.f, f.bones, o, f.guns[key], key === 'knife' || arms[key] ? 2 : key === 'bow' ? 3 : SMALL.has(key) ? 1 : 0, dt); fingers(f.mesh, f.f); f.root.position.set(o.x, o.y + r.lift, o.z); f.root.rotation.set(0, o.yaw + Math.PI, 0); if (r.tip) f.root.rotateZ(r.tip); f.root.updateMatrixWorld(); }
        if (!f.mate) continue; v.set(o.x, o.y + (o.alive ? 2.02 - 0.55 * o.low : 0.7), o.z).project(camera); if (v.z > 1 || Math.abs(v.x) > 0.97 || Math.abs(v.y) > 0.94) continue; const t = f.tag, k = mark(i); t.hidden = false; t.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px, ${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%, -100%)`; const c = (o.down ? 'down ' : !o.alive ? 'dead ' : '') + (k === 2 ? 'talks' : ''); if (t.className !== c) t.className = c; const far2 = d > 25 ? ` ${Math.round(d / 5) * 5} m` : ''; if (f.said !== far2) { f.said = far2; t.dataset.far = far2; }
      }
    },
    /** The end of the barrel, for flame and smoke. */
    muzzle(i) { const f = L[i], g = f && f.root.visible && f.guns[f.held]; return g ? g.localToWorld(v.set(0, 0.031, g.userData.long || -0.4)) : null; },
    /** Whoever was shot jumps no further: a raised one stands again at once. */
    stand(i) { if (L[i]) L[i].f.fall = 0; },
  };
}
