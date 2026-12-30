// The bodies of hunters and of the dead as a bullet meets them: rods with round ends, laid along the joints the picture is drawn with.
// No graphics here. To the right, up, forward, seen from the feet.
/** How far along a line it first meets a rod from a to b with radius r, or -1. dx, dy, dz has length one. */
export function rod(x, y, z, dx, dy, dz, ax, ay, az, bx, by, bz, r) {
  const ux = bx - ax, uy = by - ay, uz = bz - az, ox = x - ax, oy = y - ay, oz = z - az, uu = ux * ux + uy * uy + uz * uz, ud = ux * dx + uy * dy + uz * dz, uo = ux * ox + uy * oy + uz * oz, od = dx * ox + dy * oy + dz * oz, oo = ox * ox + oy * oy + oz * oz, a = uu - ud * ud;
  { const t = Math.max(0, Math.min(1, uo / uu)), X = ox - ux * t, Y = oy - uy * t, Z = oz - uz * t; if (X * X + Y * Y + Z * Z < r * r) return 0; } // it begins inside
  let end = ud > 0 ? 0 : 1; if (a > 1e-7) { const b = uu * od - uo * ud, c = uu * oo - uo * uo - r * r * uu, h = b * b - a * c; if (h < 0) return -1; const t = (-b - Math.sqrt(h)) / a, s = uo + t * ud; if (s > 0 && s < uu) return t >= 0 ? t : -1; end = s <= 0 ? 0 : 1; }
  const px = end ? x - bx : ox, py = end ? y - by : oy, pz = end ? z - bz : oz, b = dx * px + dy * py + dz * pz, h = b * b - (px * px + py * py + pz * pz - r * r); if (h < 0) return -1; const t = -b - Math.sqrt(h); return t >= 0 ? t : -1;
}
// [zone, right, up, forward, right, up, forward, radius]. The dead sag to one side: this is somebody who sags to the left, the others are the same in a mirror.
const LEGS = [['legs', -0.17, 0.84, 0, -0.17, 0.46, 0.12, 0.125], ['legs', -0.17, 0.46, 0.12, -0.11, 0.09, -0.03, 0.11], ['legs', -0.03, 0.83, 0, 0.05, 0.46, 0.14, 0.125], ['legs', 0.05, 0.46, 0.14, 0.11, 0.09, 0, 0.11]];
/** arms: an arm is only asked when nothing behind it was met, so that a raised hand never saves the chest. */
export const DEAD = {
  calm: { parts: [['body', -0.12, 0.88, -0.01, -0.08, 1.3, 0.04, 0.17], ['body', -0.2, 1.27, 0.05, 0.05, 1.24, 0.04, 0.095], ...LEGS], arms: [['arms', -0.23, 1.31, 0.05, -0.31, 1.05, 0, 0.065], ['arms', -0.31, 1.05, 0, -0.29, 0.74, 0.14, 0.06], ['arms', 0.08, 1.28, 0.05, 0.16, 1.01, 0, 0.065], ['arms', 0.16, 1.01, 0, 0.15, 0.7, 0.14, 0.06]] },
  hunt: { parts: [['body', -0.12, 0.86, 0, -0.08, 1.26, 0.13, 0.175], ['body', -0.19, 1.23, 0.15, 0.06, 1.2, 0.13, 0.095], ['legs', -0.17, 0.82, 0, -0.17, 0.46, 0.18, 0.14], ['legs', -0.17, 0.46, 0.17, -0.1, 0.1, -0.02, 0.13], ['legs', -0.03, 0.81, 0, 0.07, 0.46, 0.18, 0.14], ['legs', 0.07, 0.46, 0.17, 0.1, 0.1, -0.02, 0.13]], arms: [['arms', -0.22, 1.27, 0.15, -0.28, 1.14, 0.39, 0.065], ['arms', -0.28, 1.14, 0.39, -0.15, 1.2, 0.74, 0.065], ['arms', 0.09, 1.23, 0.13, 0.13, 1.06, 0.36, 0.065], ['arms', 0.13, 1.06, 0.36, 0.06, 1.05, 0.72, 0.065]] },
  /** The arms thrown up before a blow. */ up: [['arms', -0.22, 1.27, 0.12, -0.38, 1.5, 0.1, 0.07], ['arms', -0.38, 1.5, 0.1, -0.35, 1.72, 0.15, 0.065], ['arms', 0.09, 1.25, 0.12, 0.27, 1.48, 0.1, 0.07], ['arms', 0.27, 1.48, 0.1, 0.25, 1.72, 0.15, 0.065]],
};
/** The arms of a hunter: with the gun low, with the gun at the eye; then the same while crouching. */
export const HOLD = [
  [[-0.14, 1.35, 0.07, -0.06, 1.23, 0.32, 0.065], [-0.06, 1.23, 0.32, 0.03, 1.16, 0.58, 0.06], [0.13, 1.36, -0.08, 0.35, 1.19, 0.01, 0.065], [0.35, 1.19, 0.01, 0.2, 1.21, 0.28, 0.06]],
  [[-0.14, 1.35, 0.07, -0.1, 1.38, 0.35, 0.065], [-0.1, 1.38, 0.35, -0.03, 1.47, 0.64, 0.06], [0.13, 1.36, -0.08, 0.31, 1.38, 0.15, 0.065], [0.31, 1.38, 0.15, 0.1, 1.52, 0.3, 0.06]],
  [[-0.1, 0.75, 0.15, -0.08, 0.56, 0.35, 0.065], [-0.08, 0.56, 0.35, 0.05, 0.54, 0.61, 0.06], [0.17, 0.78, 0, 0.39, 0.6, 0.04, 0.065], [0.39, 0.6, 0.04, 0.2, 0.6, 0.27, 0.06]],
  [[-0.1, 0.75, 0.15, -0.08, 0.78, 0.43, 0.065], [-0.08, 0.78, 0.43, -0.04, 0.85, 0.72, 0.06], [0.17, 0.78, 0, 0.3, 0.78, 0.26, 0.065], [0.3, 0.78, 0.26, 0.1, 0.91, 0.43, 0.06]],
];
