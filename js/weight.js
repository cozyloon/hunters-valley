// Weight: the physics engine (Rapier) for what falls, rolls and is thrown about. Only the picture: the rules know nothing of it, so nobody gains or loses by it.
// It knows the same walls, floors and ground as the rules, but only round about where something moves. No three.js here, so it can be tried without a browser.
const STEP = 1 / 60, CELL = 8, FINE = 0.5, KEEP = 5;
let R = null, asked = null;
/** Fetches the engine once. Nothing if it does not come. bytes: for trying it out. */
export const loadWeight = bytes => asked ||= (async () => { const [m, b] = await Promise.all([import('../vendor/rapier-0.21.0.js'), bytes || fetch(new URL('../vendor/rapier-0.21.0.wasm', import.meta.url)).then(r => { if (!r.ok) throw new Error('engine'); return r.arrayBuffer(); })]); await m.init(b); R = m; return true; })().catch(() => { asked = null; return false; });

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; }, xyz = a => ({ x: a[0], y: a[1], z: a[2] }), arr = v => [v.x, v.y, v.z];
/** The turn that brings the y axis to d. */
const upTo = d => { const w = 1 + d[1]; if (w < 1e-6) return { x: 1, y: 0, z: 0, w: 0 }; const l = Math.hypot(d[2], d[0], w); return { x: d[2] / l, y: 0, z: -d[0] / l, w: w / l }; };
const spin = (q, v) => { const u = [q.x, q.y, q.z], t = cross(u, v).map(k => k * 2), c = cross(u, t); return [v[0] + q.w * t[0] + c[0], v[1] + q.w * t[1] + c[1], v[2] + q.w * t[2] + c[2]]; }, back = (q, v) => spin({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, v);
// groups: 1 the world, 2 bodies, 4 loose things, 8 splinters
const WORLD = 0x0001ffff, BODY = 0x00020007, LOOSE = 0x00040007, CHIP = 0x00080001;

/** The parts of a body: [name, from joint, to joint, thickness, weight]. Joint numbers as in js/fall.js; 17 is the top of the skull. */
const PARTS = [['hip', 0, 2, 0.115, 16], ['chest', 2, 4, 0.125, 22], ['head', 4, 17, 0.088, 5], ['armL', 5, 6, 0.048, 2.2], ['handL', 6, 7, 0.04, 1.6], ['armR', 8, 9, 0.048, 2.2], ['handR', 9, 10, 0.04, 1.6], ['legL', 11, 12, 0.072, 8], ['footL', 12, 13, 0.052, 4], ['legR', 14, 15, 0.072, 8], ['footR', 15, 16, 0.052, 4]];
/** Ball joints: parent, child, the joint, and how far it bends out of the way it hung in life (degrees). */
const BALLS = [[0, 1, 2, 38], [1, 2, 4, 42], [1, 3, 5, 105], [1, 5, 8, 105], [0, 7, 11, 95], [0, 9, 14, 95]];
/** Hinges: parent, child, the joint, and to which side: 1 the knee goes forward, -1 the elbow goes back. */
const HINGES = [[3, 4, 6, -1], [5, 6, 9, -1], [7, 8, 12, 1], [9, 10, 15, 1]];
/** Which part carries which joint. */
const ON = { 0: 0, 11: 0, 14: 0, 2: 1, 5: 1, 8: 1, 4: 2, 17: 2, 6: 4, 7: 4, 9: 6, 10: 6, 12: 8, 13: 8, 15: 10, 16: 10 };

export function makeWeight(space, { most = 9, tops = null } = {}) {
  if (!R) return null;
  const ROOM = 60; let world, solid, field, bodies, loose, spare = 0, clock = 0, fresh = false; const owner = new Map(); const start = () => { for (const b of bodies || []) b.gone = true; for (const s of loose || []) s.gone = true; world?.free(); world = new R.World({ x: 0, y: -9.8, z: 0 }); world.timestep = STEP; solid = new Map(); field = new Map(); bodies = []; loose = new Set(); owner.clear(); }; start(); { /* the very first step wakes the engine and takes a while: now, not in the middle of a hunt */ const o = world.createRigidBody(R.RigidBodyDesc.dynamic()); world.createCollider(R.ColliderDesc.ball(0.1), o); for (let i = 0; i < 3; i++) world.step(); start(); }
  /** Walls and ground round a point. */
  function near(x, z, reach = 3) {
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
      const k = i * 4096 + j; if (field.has(k)) continue; const own = { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, c: [], s: [] }; field.set(k, own); const n = CELL / FINE, x0 = i * CELL, z0 = j * CELL, h = new Float32Array((n + 1) * (n + 1)); for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) h[a * (n + 1) + b] = space.ground(x0 + a * FINE, z0 + b * FINE); // columns along x, rows along z
      own.c.push(world.createCollider(R.ColliderDesc.heightfield(n, n, h, { x: CELL, y: 1, z: CELL }).setTranslation(x0 + CELL / 2, 0, z0 + CELL / 2).setFriction(0.9).setCollisionGroups(WORLD)));
      for (let a = 2; a < CELL; a += 4) for (let b = 2; b < CELL; b += 4) for (const o of space.here(x0 + a, z0 + b)) { if (own.s.includes(o)) continue; own.s.push(o); const had = solid.get(o); if (had) { had.n++; continue; } const it = { n: 1, c: null }; solid.set(o, it); const drawn = tops && tops.get(o), top = o.y1 - (drawn && drawn.drop || 0), y0 = Math.max(o.y0, -6), y = (y0 + top) / 2, hy = (top - y0) / 2; if (!(hy > 0.004)) continue; const d = o.r ? R.ColliderDesc.cylinder(hy, o.r) : R.ColliderDesc.cuboid(o.hx, hy, o.hz); if (!o.r) { const t = Math.atan2(o.s, o.c) / 2; d.setRotation({ x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }); } it.c = world.createCollider(d.setTranslation(o.x, y, o.z).setFriction(0.8).setCollisionGroups(WORLD)); if (drawn && drawn.rail) { /* the boards at the sides of a cart */ const h = (drawn.drop + drawn.rail) / 2, t = Math.atan2(o.s, o.c) / 2; it.rails = [-1, 1].map(s => world.createCollider(R.ColliderDesc.cuboid(0.025, h, drawn.d).setRotation({ x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }).setTranslation(o.x + s * (drawn.w + 0.03) * o.c, top + h, o.z - s * (drawn.w + 0.03) * o.s).setFriction(0.8).setCollisionGroups(WORLD))); } }
    }
  }
  /** Walls and ground that nothing lies on any more are forgotten. */
  function prune() { const P = []; for (const b of bodies) P.push(b.B[0].translation()); for (const s of loose) P.push(s.o.translation()); for (const [k, f] of field) { if (P.some(p => Math.abs(p.x - f.x) < CELL * 1.7 && Math.abs(p.z - f.z) < CELL * 1.7)) continue; for (const c of f.c) world.removeCollider(c, false); for (const o of f.s) { const it = solid.get(o); if (!--it.n) { if (it.c) world.removeCollider(it.c, false); for (const c of it.rails || []) world.removeCollider(c, false); solid.delete(o); } } field.delete(k); } }
  /** A body that has lost its strength. P: its joints, V: how fast each goes, both as [x, y, z] behind each other. fat: how thick it is. tie: it stays within reach of this spot. */
  function body({ P, V, size = 1, tie = null, front }) {
    const at = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], going = i => [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]]; near(P[0], P[2]);
    const B = PARTS.map(([, a, b, r, kg]) => {
      const p = at(a), q = at(b), l = len(sub(q, p)), d = unit(sub(q, p)), m = p.map((v, i) => (v + q[i]) / 2), va = going(a), vb = going(b), v = va.map((k, i) => (k + vb[i]) / 2), w = cross(d, sub(vb, va)).map(k => k / Math.max(0.1, l)); r *= size;
      const o = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...m).setRotation(upTo(d)).setLinvel(...v).setAngvel(xyz(w)).setLinearDamping(0.12).setAngularDamping(1.6).setCcdEnabled(kg < 6)); let c = R.ColliderDesc.capsule(Math.max(0.01, l / 2 - r * 0.45), r); if (a === 0 || a === 2) c = R.ColliderDesc.roundCuboid(0.09 * size, Math.max(0.02, l / 2 - 0.02), 0.035 * size, 0.055 * size); world.createCollider(c.setMass(kg * size).setFriction(kg < 6 ? 0.45 : 0.85).setRestitution(0.02).setCollisionGroups(BODY), o); return o;
    });
    for (const o of B) owner.set(o.handle, () => S); const local = (o, p) => back(o.rotation(), sub(p, arr(o.translation()))), hold = Object.entries(ON).map(([i, k]) => [+i, B[k], local(B[k], at(+i))]), F = front ? unit(front) : [0, 0, 1];
    for (const [a, b, i] of BALLS) world.createImpulseJoint(R.JointData.spherical(xyz(local(B[a], at(i))), xyz(local(B[b], at(i)))), B[a], B[b], true).setContactsEnabled(false);
    const limits = BALLS.map(([a, b, , deg]) => { /* where the child points when the body hangs, seen from the parent */ const rest = a === 0 && b === 1 || a === 1 && b === 2 ? [0, 1, 0] : b === 3 || b === 5 ? null : [0, -1, 0]; const out = b === 3 ? unit(sub(at(5), at(8))) : b === 5 ? unit(sub(at(8), at(5))) : null, dir = rest || back(B[a].rotation(), unit(add(out, spin(B[a].rotation(), [0, -1, 0]), 0.8))); return [B[a], B[b], dir, Math.cos(deg * Math.PI / 180)]; });
    for (const [a, b, i, side] of HINGES) {
      const u = unit(sub(at(PARTS[a][2]), at(PARTS[a][1]))), v = unit(sub(at(PARTS[b][2]), at(PARTS[b][1]))); let ax = cross(u, v); const bent = Math.atan2(len(ax), dot(u, v)); // how far it is bent now
      if (len(ax) < 0.12) { ax = cross(F, u); if (side < 0) ax = ax.map(k => -k); } ax = unit(ax); const j = R.JointData.revolute(xyz(local(B[a], at(i))), xyz(local(B[b], at(i))), xyz(ax)); // both parts share no turn, so the axis is told for each
      j.axis = xyz(back(B[a].rotation(), ax)); const jt = world.createImpulseJoint(R.JointData.spherical(xyz(local(B[a], at(i))), xyz(local(B[b], at(i)))), B[a], B[b], true); jt.setContactsEnabled(false); limits.push([B[a], B[b], [0, 1, 0], null, back(B[a].rotation(), ax), back(B[b].rotation(), ax), bent]);
    }
    const S = { B, P, asleep: false, woke: clock, kg: size, tie, gone: false,
      read(P) { for (const [i, o, l] of hold) { const p = add(arr(o.translation()), spin(o.rotation(), l)); P[i * 3] = p[0]; P[i * 3 + 1] = p[1]; P[i * 3 + 2] = p[2]; } },
      free() { if (S.gone) return; S.read(P); S.gone = true; for (const o of B) { owner.delete(o.handle); world.removeRigidBody(o); } bodies = bodies.filter(q => q !== S); },
      /** A twitch of one part. */
      jerk(i, x, y, z) { const m = B[i].mass(); B[i].applyImpulse({ x: x * m, y: y * m, z: z * m }, true); },
      /** Joints of flesh do not turn all the way round: what goes too far is brought back. */
      hold() {
        gentle = clock - S.woke > 2 ? 0.35 : 1;
        for (const [a, b, dir, least, ax, bx] of limits) { const qa = a.rotation(), qb = b.rotation(), y = spin(qb, [0, 1, 0]);
          if (least !== null) { const d = spin(qa, dir), c = dot(d, y); if (c < least) turn(a, b, unit(cross(y, d)), Math.min(0.9, Math.acos(Math.max(-1, c)) - Math.acos(least)) * 7); }
          else { const A = spin(qa, ax), Bx = spin(qb, bx), off = cross(Bx, A), u = spin(qa, [0, 1, 0]), s = Math.atan2(dot(cross(u, y), A), dot(u, y)); turn(a, b, off, 9 * Math.min(1, len(off))); if (s < 0.02) turn(a, b, A, Math.min(1, 0.02 - s) * 11); else if (s > 2.3) turn(a, b, A.map(k => -k), Math.min(1, s - 2.3) * 14); } }
        if (tie) { const o = B[0], p = o.translation(), dx = tie.x - p.x, dz = tie.z - p.z, d = Math.hypot(dx, dz); if (d > 0.45) { const v = o.linvel(), k = Math.min(3, (d - 0.45) * 5) / d; o.setLinvel({ x: v.x * 0.8 + dx * k, y: v.y, z: v.z * 0.8 + dz * k }, true); } }
      },
      /** What hardly moves any more is calmed, and then lies still. */
      settle() { const old = clock - S.woke > KEEP, soft = clock - S.woke > 2.5 ? 0.2 : 1; let most = 0; for (const o of B) { const v = o.linvel(), w = o.angvel(); const n = Math.max(Math.hypot(v.x, v.y, v.z), Math.hypot(w.x, w.y, w.z) * 0.15); most = Math.max(most, o.mass() < 6 ? n * soft : n); } S.calm = most < (old ? 0.5 : 0.16) ? (S.calm || 0) + STEP : 0; if (!S.calm) return; const k = old ? 0.8 : 0.93; for (const o of B) { const v = o.linvel(), w = o.angvel(); o.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, false); o.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, false); } if (S.calm > 0.6) { for (const o of B) o.sleep(); S.calm = 0; } } };
    bodies.push(S); while (bodies.length > most) { const o = bodies.find(b => b.asleep) || bodies[0]; o.free(); } return S;
  }
  let gentle = 1;
  /** Both parts get a turning speed towards each other. */
  function turn(a, b, axis, w) { w *= gentle; const va = a.angvel(), vb = b.angvel(), rel = (vb.x - va.x) * axis[0] + (vb.y - va.y) * axis[1] + (vb.z - va.z) * axis[2], ma = a.mass(), mb = b.mass(), k = w - rel; if (k <= 0) return; const fa = mb / (ma + mb), fb = ma / (ma + mb); a.setAngvel({ x: va.x - axis[0] * k * fa, y: va.y - axis[1] * k * fa, z: va.z - axis[2] * k * fa }, false); b.setAngvel({ x: vb.x + axis[0] * k * fb, y: vb.y + axis[1] * k * fb, z: vb.z + axis[2] * k * fb }, false); }
  /** A loose thing. shape: ball r, drum r h (half), box a b c (halves). */
  function thing({ p, q = { x: 0, y: 0, z: 0, w: 1 }, v = [0, 0, 0], w = [0, 0, 0], shape, kg = 1, chip = false, bounce = 0.2, grip = 0.7 }) {
    near(p[0], p[2], chip ? 1 : 2); const D = R.ColliderDesc, c = shape.ball ? D.ball(shape.ball) : shape.drum ? D.cylinder(shape.drum[1], shape.drum[0]) : D.cuboid(...shape.box), o = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...p).setRotation(q).setLinvel(...v).setAngvel(xyz(w)).setLinearDamping(0.1).setAngularDamping(shape.box ? 0.5 : 0.9).setCcdEnabled(true)); world.createCollider(c.setMass(kg).setFriction(grip).setRestitution(bounce).setCollisionGroups(chip ? CHIP : LOOSE), o);
    const S = { o, t: 0, long: !chip && shape.box && shape.box[2] > 0.1 ? shape.box[2] : 0, gone: false, hit: 0, last: 0, get asleep() { return o.isSleeping(); }, push(v, w) { o.applyImpulse(xyz(v), true); if (w) o.applyTorqueImpulse(xyz(w), true); }, free() { if (S.gone) return; S.gone = true; owner.delete(o.handle); world.removeRigidBody(o); loose.delete(S); } }; owner.set(o.handle, () => S); loose.add(S); fresh = true; return S;
  }
  /** The ground is only a skin: whatever was pressed through it is put back on top. */
  const above = (o, r) => { const p = o.translation(), g = space.ground(p.x, p.z) + r; if (p.y >= g) return; o.setTranslation({ x: p.x, y: g + 0.01, z: p.z }, false); const v = o.linvel(); o.setLinvel({ x: v.x * 0.6, y: Math.max(0, v.y), z: v.z * 0.6 }, false); };
  /** The ends of a long thing are kept above the ground too: h is half its length, along z. */
  const level = (o, h) => { for (const k of [h, -h]) { const p = o.translation(), q = o.rotation(), d = spin(q, [0, 0, k]), g = space.ground(p.x + d[0], p.z + d[2]) + 0.012 - (p.y + d[1]); if (g <= 0) continue; const a = unit(d), b = unit([d[0], d[1] + g, d[2]]), c = cross(a, b), w = 1 + dot(a, b), l = Math.hypot(...c, w), r = { x: c[0] / l, y: c[1] / l, z: c[2] / l, w: w / l }; o.setRotation({ x: r.w * q.x + r.x * q.w + r.y * q.z - r.z * q.y, y: r.w * q.y - r.x * q.z + r.y * q.w + r.z * q.x, z: r.w * q.z + r.x * q.y - r.y * q.x + r.z * q.w, w: r.w * q.w - r.x * q.x - r.y * q.y - r.z * q.z }, false); const v = o.angvel(); o.setAngvel({ x: v.x * 0.5, y: v.y * 0.8, z: v.z * 0.5 }, false); } };
  const inert = f => !!f.parent()?.isDynamic(); // a plain no: the engine takes undefined for a yes
  return {
    /** Lets two bodies fall in small portions while nobody plays, so that the browser has made its fast version of the engine before the first real fall. */
    async warm(x, z, busy = () => false) {
      const y = space.ground(x, z), rows = [[0, 0, 0.94], [2, 0, 1.2], [4, 0, 1.5], [17, 0, 1.7], [5, 0.17, 1.42], [6, 0.2, 1.14], [7, 0.2, 0.9], [8, -0.17, 1.42], [9, -0.2, 1.14], [10, -0.2, 0.9], [11, 0.1, 0.9], [12, 0.1, 0.5], [13, 0.1, 0.09], [14, -0.1, 0.9], [15, -0.1, 0.5], [16, -0.1, 0.09]], L = [];
      for (let k = 0; k < 2 && !busy(); k++) { const P = new Float64Array(54), V = new Float64Array(54); for (const [i, a, b] of rows) { P.set([x + a + k * 0.3, y + b, z], i * 3); V[i * 3 + 2] = b; } L.push(body({ P, V })); }
      for (let i = 0; i < 50 && !busy(); i++) { for (let j = 0; j < 2; j++) this.step(STEP); await new Promise(r => setTimeout(r, 12)); } for (const b of L) b.free();
    },
    body, thing, near, get bodies() { return bodies; }, get loose() { return loose; }, clear() { start(); spare = 0; },
    /** A bullet or a blow along a line: the first body or loose thing in its way is struck. Returns where. */
    strike(x, y, z, dx, dy, dz, far, hard) { if (!bodies.length && !loose.size) return null; const ray = new R.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), h = world.castRay(ray, far, true, undefined, undefined, undefined, undefined, inert); if (!h) return null; const t = h.timeOfImpact ?? h.toi, o = h.collider.parent(); if (!o) return null; const p = { x: x + dx * t, y: y + dy * t, z: z + dz * t }, k = Math.min(hard, o.mass() * 7); o.applyImpulseAtPoint({ x: dx * k, y: dy * k + k * 0.12, z: dz * k }, p, true); return { ...p, of: owner.get(o.handle)?.() }; },
    /** Everything round about is thrown outwards. */
    blast(x, y, z, reach, hard) { const f = (o, soft) => { const p = o.translation(), v = [p.x - x, p.y - y + 0.35, p.z - z], d = len(v); if (d > reach) return; const u = unit(v), k = hard * (1 - d / reach) * soft, m = o.mass(); o.applyImpulse({ x: u[0] * k * m, y: (u[1] + 0.35) * k * m, z: u[2] * k * m }, true); o.applyTorqueImpulse({ x: (Math.random() - 0.5) * k * m * 0.02, y: (Math.random() - 0.5) * k * m * 0.02, z: (Math.random() - 0.5) * k * m * 0.02 }, true); }; for (const b of bodies) for (const o of b.B) f(o, b.tie ? 0.22 : 0.5); for (const s of loose) f(s.o, 1.3); },
    step(dt) {
      let live = false; for (const b of bodies) { const was = b.asleep; b.asleep = b.B.every(o => o.isSleeping()); if (was && !b.asleep) b.woke = clock; if (!b.asleep) live = true; } if (!live) for (const s of loose) if (!s.asleep) { live = true; break; } if (!live && fresh) { fresh = false; world.step(); return 1; } /* what lies still from the beginning has to be known to bullets too */ if (!live) { spare = 0; if (field.size > ROOM) prune(); return 0; } if (field.size > ROOM * 2) prune();
      spare = Math.min(spare + dt, 3 * STEP); let n = 0; while (spare >= STEP) { spare -= STEP; clock += STEP; n++; for (const b of bodies) if (!b.asleep) { for (let i = 0; i < b.B.length; i++) above(b.B[i], PARTS[i][3] * b.kg * 0.5); b.hold(); b.settle(); } for (const s of loose) { s.t += STEP; if (!s.o.isSleeping()) { above(s.o, s.long ? 0.02 : 0.004); if (s.long) level(s.o, s.long); } const v = s.o.linvel(); s.last = s.hit; s.hit = Math.hypot(v.x, v.y, v.z); } world.step(); for (const s of loose) { const v = s.o.linvel(), now = Math.hypot(v.x, v.y, v.z); if (s.hit - now > 1.1) s.knock = Math.max(s.knock || 0, s.hit - now); } }
      return n;
    },
  };
}
