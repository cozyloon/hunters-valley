// The blue lightning around a bounty that lies ready: small bolts run around the box, creep over the ground and reach up. When the demon is gone, one great strike comes first.
import { VIEW, THREE, shader, U, FOG } from './gfx.js';
import { clamp } from './math.js';
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const MOST = 52, SEG = 11, LONG = 1.5; // bolts, pieces in each, and how long the first strike lasts

export function makeSparks(scene, fx) {
  /** A mesh of bolts. most: how many, core and halo: colours, through: seen through everything, however far. */
  function ribbons(most, core, halo, through) {
    const N = most * (SEG + 1) * 2, pos = new Float32Array(N * 3), inf = new Float32Array(N * 2), ix = [], g = new THREE.BufferGeometry(); let n = 0;
    for (let b = 0; b < most; b++) for (let s = 0; s < SEG; s++) { const i = (b * (SEG + 1) + s) * 2; ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2); }
    const ap = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), ai = new THREE.BufferAttribute(inf, 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', ap); g.setAttribute('aI', ai); g.setIndex(ix);
    const mesh = new THREE.Mesh(g, shader(`attribute vec2 aI; varying vec2 vI; varying vec3 vP; void main(){ vI = aI; vP = position; gl_Position = projectionMatrix*viewMatrix*vec4(position, 1.); ${through ? 'gl_Position.z = 0.;' : ''} }`,
      `varying vec2 vI; varying vec3 vP; ${FOG} void main(){ float r = abs(vI.x), core = smoothstep(.17, .05, r), halo = pow(max(0., 1. - r), 2.6); gl_FragColor = vec4((vec3(${core})*core + vec3(${halo})*halo)*vI.y${through ? '' : '*(1. - clamp(fogAmount(vP), 0., 1.))'}, 1.);${END}`, {}, { transparent: true, depthWrite: false, depthTest: !through, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    mesh.frustumCulled = false; mesh.renderOrder = through ? 11 : 9; mesh.visible = false; scene.add(mesh);
    return { clear() { n = 0; },
      /** Writes the line in P as a ribbon that faces the eye. */
      draw(cam, w, l) {
        if (n >= most) return; const o = n++ * (SEG + 1) * 2;
        for (let s = 0; s <= SEG; s++) { D.subVectors(P[Math.min(SEG, s + 1)], P[Math.max(0, s - 1)]); C.subVectors(cam, P[s]); const d = C.length(); O.crossVectors(D, C).normalize().multiplyScalar(Math.max(w, d * 0.0055) * (s === 0 || s === SEG ? 0.35 : 1)); const i = o + s * 2; pos.set([P[s].x + O.x, P[s].y + O.y, P[s].z + O.z, P[s].x - O.x, P[s].y - O.y, P[s].z - O.z], i * 3); inf.set([1, l, -1, l], i * 2); }
      },
      show() { mesh.visible = n > 0; if (n) { g.setDrawRange(0, n * SEG * 6); ap.needsUpdate = ai.needsUpdate = true; } } };
  }
  const P = Array.from({ length: SEG + 1 }, () => new THREE.Vector3()), D = new THREE.Vector3(), C = new THREE.Vector3(), O = new THREE.Vector3(), blue = ribbons(MOST, '2.6, 3.7, 5.2', '.08, .46, 2.3', false), omen = ribbons(18, '5., 3.5, 2.', '2.4, .62, .10', true), draw = blue.draw, over = new Map(); // omen: what only the sight shows
  const at = new Map(), bursts = []; let zapAt = 0;
  /** One bolt keeps its crooked shape for a blink and then takes another. */
  const jag = b => { b.j = Array.from({ length: SEG + 1 }, (_, s) => { const k = Math.min(1, s, SEG - s); return [rnd() * k, rnd() * k, rnd() * k]; }); b.left = b.life = 0.045 + Math.random() * 0.075; b.on = Math.random() < b.often; b.a = Math.random() * 6.283; b.r = Math.random(); b.l = 0.55 + Math.random() * 0.6; };
  const bolt = (often, o) => { const b = { often, ...o }; jag(b); return b; };
  const line = (b, x0, y0, z0, x1, y1, z1, k) => { for (let s = 0; s <= SEG; s++) { const u = s / SEG, j = b.j[s]; P[s].set(x0 + (x1 - x0) * u + j[0] * k, y0 + (y1 - y0) * u + j[1] * k, z0 + (z1 - z0) * u + j[2] * k); } };
  const make = f => ({ x: f.x, y: f.y, z: f.z, t: 0, B: [...[0, 1, 2, 3, 4, 5].map(i => bolt(0.9, { k: 'ring', i, dir: i % 2 ? -1 : 1, tip: 0.2 + i * 0.24, turn: i * 1.7 })), bolt(0.65, { k: 'ground' }), bolt(0.65, { k: 'ground' }), bolt(0.65, { k: 'ground' }), bolt(0.5, { k: 'up' }), bolt(0.35, { k: 'up' })] });
  return {
    /** The demon is gone: lightning strikes the place. */
    strike(e) { bursts.push({ x: e.x, y: e.y, z: e.z, t: 0, B: [...[0, 1, 2].map(i => bolt(0.7, { k: 'sky', i })), ...[0, 1, 2, 3, 4, 5].map(i => bolt(0.8, { k: 'wave', i })), ...[0, 1, 2, 3].map(() => bolt(0.75, { k: 'far' }))] }); },
    reset() { at.clear(); bursts.length = 0; over.clear(); for (const r of [blue, omen]) { r.clear(); r.show(); } U.uArc.value.w = 0; },
    /** play(name, options): makes a sound. calm: no flashes. seen: enemies with a bounty, as the sight shows them. sight: 0 to 1. */
    update(S, dt, cam, play, calm, seen, sight) {
      blue.clear(); omen.clear(); const arc = U.uArc.value; let best = 1e9, power = 0; const light = (x, y, z, p, d) => { if (d < best) { best = d; arc.set(x, y, z, 0); power = p; } };
      for (const [id, o] of at) if (!S.finds.some(f => f.id === id)) { at.delete(id); bursts.push({ x: o.x, y: o.y, z: o.z, t: LONG - 0.45, B: [0, 1, 2, 3].map(i => bolt(0.8, { k: 'wave', i })) }); } // taken up: it lets go
      for (const f of S.finds) { if (f.k !== 'bounty') continue; const o = at.get(f.id) || at.set(f.id, make(f)).get(f.id), d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z); if (d > VIEW) continue; o.t += dt; const grow = clamp(o.t / 0.5), q = o.y - 0.02, low = o.y - 0.125;
        for (const b of o.B) { if ((b.left -= dt) < 0) jag(b); if (!b.on || d > 45 && b.k !== 'ring') continue; const l = b.l * grow * (0.45 + 0.55 * b.left / b.life);
          if (b.k === 'ring') { const a0 = o.t * (3.1 + b.i * 0.7) * b.dir + b.turn, R = 0.29 + b.i * 0.04 + b.r * 0.04, ct = Math.cos(b.tip), st = Math.sin(b.tip), cp = Math.cos(b.turn), sp = Math.sin(b.turn); for (let s = 0; s <= SEG; s++) { const a = a0 + s / SEG * 2.5, j = b.j[s], x = Math.cos(a) * R, z = Math.sin(a) * R, y = z * st * 0.75, w = z * ct; P[s].set(o.x + x * cp - w * sp + j[0] * 0.05, Math.max(low + 0.01, q + 0.1 + y + j[1] * 0.06), o.z + x * sp + w * cp + j[2] * 0.05); } draw(cam, 0.05, l); }
          else if (b.k === 'ground') { const R = 0.5 + b.r * 0.55, c = Math.cos(b.a), s = Math.sin(b.a); line(b, o.x + c * 0.13, o.y + 0.03, o.z + s * 0.1, o.x + c * R, low + 0.015, o.z + s * R, 0.06); for (const p of P) p.y = Math.max(low + 0.012, p.y - 0.05); draw(cam, 0.034, l * 0.85); }
          else { line(b, o.x + rnd(0.02), o.y + 0.08, o.z, o.x + Math.cos(b.a) * 0.3, o.y + 0.65 + b.r * 0.9, o.z + Math.sin(b.a) * 0.3, 0.075); draw(cam, 0.045, l); } }
        light(o.x, o.y + 0.35, o.z, grow * (calm ? 2.6 : 1.9 + o.B[0].l * o.B[0].left / o.B[0].life), d); if (dt && d < 40 && Math.random() < dt * 9) fx.puff(o.x + rnd(0.16), o.y + 0.05, o.z + rnd(0.12), { k: 1, r: 0.008 + Math.random() * 0.01, life: 0.35 + Math.random() * 0.45, c: [0.9, 2.6, 7], vx: rnd(0.9), vy: 0.5 + Math.random() * 1.3, vz: rnd(0.9), g: 3, drag: 0.5 });
      }
      for (let i = bursts.length; i--;) { const o = bursts[i], u = (o.t += dt) / LONG, d = Math.hypot(o.x - cam.x, o.y - cam.y, o.z - cam.z); if (u >= 1) { bursts.splice(i, 1); continue; } if (d > VIEW) continue; const big = o.B.length > 5, fade = 1 - u;
        for (const b of o.B) { if ((b.left -= dt) < 0) jag(b); if (!b.on) continue; const c = Math.cos(b.a), s = Math.sin(b.a);
          if (b.k === 'sky') { if (u > 0.5) continue; line(b, o.x + c * 2, o.y + 13, o.z + s * 2, o.x + c * 0.2, o.y + 0.1, o.z + s * 0.2, 0.55); draw(cam, 0.34 - b.i * 0.08, b.l * 1.9 * (1 - u)); }
          else if (b.k === 'wave') { const R = big ? 0.4 + Math.sqrt(u) * 2.7 : 0.3 + (u - 0.7) * 2.6; for (let k = 0; k <= SEG; k++) { const a = b.a + k / SEG * 1.5, j = b.j[k]; P[k].set(o.x + Math.cos(a) * R + j[0] * 0.13, o.y + 0.08 + (big ? 0 : (u - 0.7) * 2.4) + Math.abs(j[1]) * 0.22, o.z + Math.sin(a) * R + j[2] * 0.13); } draw(cam, 0.09, b.l * fade * 1.3); }
          else { const R = 1.2 + b.r * 2; line(b, o.x, o.y + 0.25, o.z, o.x + c * R, o.y + 0.05 + b.r * 0.9, o.z + s * R, 0.17); draw(cam, 0.09, b.l * fade * 1.2); } }
        if (big) light(o.x, o.y + 1.3, o.z, fade * fade * (calm ? 4 : 13 * o.B[0].l), -1); }
      if (best < 1e9) arc.w = power;  else arc.w = 0;
      if (dt && at.size && (zapAt -= dt) < 0) { zapAt = 0.3 + Math.random() * 1.1; for (const o of at.values()) if (Math.hypot(o.x - cam.x, o.z - cam.z) < 26) { play('zap', { at: { x: o.x, y: o.y, z: o.z }, v: 0.2 + Math.random() * 0.16, near: 1.8, rate: 0.85 + Math.random() * 0.4 }); break; } }
      // lightning strikes whoever carries a bounty away, again and again: near or far, it is about as tall in the view
      for (const q of seen) { if (q.k !== 'bolt' || sight < 0.05) continue; const o = over.get(q.i) || over.set(q.i, { t: 0, gap: 0, B: [0, 1, 2, 3].map(i => bolt(i ? 0.75 : 0.95, { i })) }).get(q.i), d = Math.hypot(q.x - cam.x, q.y - cam.y, q.z - cam.z), tall = 5 + d * 0.32; if ((o.t -= dt) < -o.gap) { o.t = 0.35 + Math.random() * 0.5; o.gap = 0.12 + Math.random() * 0.25; }
        for (const b of o.B) { if ((b.left -= dt) < 0) jag(b); if (!b.on || o.t < 0) continue; const c = Math.cos(b.a), s = Math.sin(b.a), l = b.l * sight * (0.5 + 0.5 * b.left / b.life);
          if (b.i < 2) { line(b, q.x + c * tall * 0.16, q.y + 1 + tall, q.z + s * tall * 0.16, q.x, q.y + 0.9, q.z, tall * 0.055); omen.draw(cam, 0.12 + d * 0.004 - b.i * 0.03, l * (b.i ? 0.6 : 1.25)); } else { const R = 0.7 + d * 0.035; line(b, q.x, q.y + 1.1, q.z, q.x + c * R, q.y + 0.4 + b.r * R * 0.9, q.z + s * R, R * 0.14); omen.draw(cam, 0.05 + d * 0.002, l * 0.8); } } }
      blue.show(); omen.show();
    },
  };
}
