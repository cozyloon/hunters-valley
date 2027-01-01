// Showing the team a place: what lies where somebody looks, and what may travel to the teammates. No graphics or sound here, and the server uses clean() too.
/** What can be marked. Everything that is none of these is a place. */
export const KINDS = ['place', 'man', 'dead', 'demon', 'aid', 'rounds', 'gun', 'blade', 'bounty', 'body', 'clue', 'trap', 'exit'];
/** REACH: how far one can mark. STAY: seconds, a place and a danger. TWICE: two presses within this many milliseconds are a warning. */
export const REACH = 320, STAY = [14, 8], TWICE = 340;
const DANGER = new Set(['man', 'dead', 'demon']), FOUND = new Set(KINDS);
/** What the player looks at. from: the eye (or the eye of the beetle). Nothing is told that the player could not see: no bodies behind leaves, no demon that hides. Nothing when it is the sky. */
export function aimAt({ S, space, me }, from, yaw, pitch) {
  const c = Math.cos(pitch), dx = -Math.sin(yaw) * c, dy = Math.sin(pitch), dz = -Math.cos(yaw) * c, near = 0.7 /* a trunk or a post right before the face is looked past */; let w = space.ray(from.x, from.y, from.z, dx, dy, dz, REACH); if (w && w.t < near) { w = space.ray(from.x + dx * near, from.y + dy * near, from.z + dz * near, dx, dy, dz, REACH); if (w) w = { ...w, t: w.t + near }; } const end = w ? w.t : REACH; let best = null, bt = end + 0.6;
  /** r: how far beside the line still counts. */
  const look = (k, o, h, r, more = 0) => { const X = o.x - from.x, Y = o.y + h - from.y, Z = o.z - from.z, t = X * dx + Y * dy + Z * dz; if (t < 0.5 || t > bt + more) return; if (Math.hypot(X - dx * t, Y - dy * t, Z - dz * t) > r + t * 0.006) return; if (!space.spots(from.x, from.y, from.z, o.x, o.y + h, o.z)) return; best = { x: o.x, y: o.y + h, z: o.z, k }; bt = t; };
  for (const o of S.men) if (o !== me && o.alive && !o.away && o.team !== me.team && o.shown !== false) for (const h of [1.5, 0.9]) look('man', o, h - 0.55 * (o.low || 0), 0.42);
  for (const o of S.dead) if (o.st !== 'gone' && !(o.up > 0.5)) for (const h of o.kind === 'hound' ? [0.5] : [1.4, 0.8]) look('dead', o, h, 0.42);
  if (S.demon && (S.boss === 'mahasohona' || S.boss === 'riri') && !['gone', 'ash', 'none'].includes(S.demon.st)) for (const o of [S.demon, ...S.copies]) for (const h of [1.9, 1.1]) look('demon', o, h, 0.6);
  if (!best) { for (const f of S.finds) if (FOUND.has(f.k)) look(f.k, f, f.k === 'body' ? 0.3 : 0.1, f.k === 'body' ? 0.7 : 0.35, 0.6); for (const q of S.clues) if (!q.done) look('clue', q, 0.1, 0.6, 0.6); for (const q of S.traps) look('trap', q, 0.08, 0.35, 0.6); for (const q of S.exits) look('exit', { x: q.x, y: space.ground(q.x, q.z), z: q.z }, 1, 2.2, 3); }
  if (best) return best; return w ? { x: from.x + dx * w.t + w.nx * 0.05, y: from.y + dy * w.t + w.ny * 0.05, z: from.z + dz * w.t + w.nz * 0.05, k: 'place' } : null;
}
/** A mark as it came over the line, or nothing if it is not one. home: whoever sent it. */
export function clean(m, home) { const [x, y, z] = [m.x, m.y, m.z].map(v => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : NaN)); if (!(Math.hypot(x - home.x, z - home.z) < REACH + 180) || !(Math.abs(y - home.y) < 250) || !KINDS.includes(m.k)) return null; return { x, y, z, k: m.k, hot: m.hot || DANGER.has(m.k) ? 1 : 0 }; }
