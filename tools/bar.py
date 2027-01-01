"""The bar of the loading screen: a groove in old wood, the blood that fills it, its shine and one drop. Nothing but numpy and PIL.
python tools/bar.py art/bar"""
import sys, os, numpy as np
from PIL import Image
out = sys.argv[1]; os.makedirs(out, exist_ok=True); R = np.random.default_rng(1896)
def blur(a, sx, sy, wrap=False):
    for ax, s in ((1, sx), (0, sy)):
        if s <= 0: continue
        n = int(s * 3) + 1; k = np.exp(-.5 * (np.arange(-n, n + 1) / s) ** 2); k /= k.sum()
        p = [(0, 0), (0, 0)]; p[ax] = (n, n); b = np.pad(a, p, mode='wrap' if wrap and ax == 1 else 'edge')
        a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, b)
    return a
def noise(h, w, sx, sy, wrap=False): a = blur(R.standard_normal((h, w)), sx, sy, wrap); return (a - a.mean()) / a.std()
st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def save(n, rgb, a): Image.fromarray((np.clip(np.dstack([*rgb, a]), 0, 1) * 255).astype('uint8'), 'RGBA').save(f'{out}/{n}.webp', quality=86, method=6)
def light(h, k):
    gy, gx = np.gradient(h * k); n = np.sqrt(gx * gx + gy * gy + 1); return -gx / n, -gy / n, 1 / n
W, H = 1040, 72; y, x = np.mgrid[0:H, 0:W].astype(float); mid = H / 2
# the groove: cut by hand, so its edges wander, and it runs out in a point at both ends
top = mid - 17 + noise(1, W, 26, 0)[0] * 1.5 + noise(1, W, 4, 0)[0] * .6; low = mid + 17 + noise(1, W, 30, 0)[0] * 1.6 + noise(1, W, 4, 0)[0] * .6
end = st(0, 34, x[0]) ** .6 * st(0, 34, W - 1 - x[0]) ** .6; top = mid - (mid - top) * end; low = mid + (low - mid) * end
d = np.minimum(y - top, low - y); inside = st(-1, 1.2, d); deep = st(0, 15, d)
grain = noise(H, W, 60, .8) * .5 + noise(H, W, 18, 1.4) * .3
nx, ny, nz = light(-deep * 10 + grain * .5, 1); lit = np.clip(.45 * nz - .75 * ny, 0, 1.3)
wood = .05 + .11 * lit + grain * .012; rim = np.exp(-(d / 3.2) ** 2) * (.3 + .7 * st(mid - 4, mid + 14, y)) * .30 * np.clip(1 + grain * .5, .3, 2)
a = np.maximum(inside * .93, st(-9, -1, d) * .5); v = wood * inside + rim; save('groove', (v * 1.12, v * .93, v * .74), a)
# what the blood may cover
save('mask', (d * 0 + 1,) * 3, st(1.2, 3.6, d))
# the blood: thick, higher in the middle, with a round front that swells a little before it moves on
cx = W - 30; f = 20 + noise(H, W, 30, 6) * .7 - np.hypot(np.maximum(x - cx, 0) * .82, y - mid); swell = np.exp(-((x - cx) / 20) ** 2) * 2.2
body = np.sqrt(np.clip(1 - (1 - np.clip(f / 15, 0, 1)) ** 2, 0, 1)); h = blur(body * (10 + swell) + noise(H, W, 44, 7) * .8 + noise(H, W, 15, 5) * .28, 1.5, 1.5); nx, ny, nz = light(h, 1)
spec = lambda lx, ly, lz, p: np.clip((nx * lx + ny * ly + nz * lz) / np.sqrt(lx * lx + ly * ly + lz * lz), 0, 1) ** p
broken = st(-.5, 1.3, noise(H, W, 34, 8)) * .85 + .15 + np.exp(-((x - cx - 2) / 13) ** 2) * .5
dif = np.clip(.5 * nz - .55 * ny, 0, 1); s = (spec(-.1, -.9, 1, 60) * .42 + spec(-.1, -.9, 1, 9) * .07) * np.clip(broken, 0, 1.2); dark = .8 + .2 * st(-1, 1, noise(H, W, 50, 9))
r = (.13 + .30 * dif) * dark; save('blood', (r + s * .95, r * .05 + s * .58, r * .045 + s * .50), st(0, 2.2, f) * .98)
# the shine that travels over it: soft and broken, the same at both ends so that it can run on
g = np.clip(noise(H, W, 26, 3.2, True) - .55, 0, 2) * np.exp(-((y - mid + 6) / 7) ** 2); save('shine', (g * 0 + 1, g * 0 + .46, g * 0 + .36), np.clip(g * .34, 0, .5))
# one drop: round below, drawn out above
h2, w2 = 72, 40; y, x = np.mgrid[0:h2, 0:w2].astype(float); t = np.clip((y - 4) / 62, 0, 1); wide = 13.5 * np.where(t < .7, (t / .7) ** 1.7 * .93 + .07, np.sqrt(np.clip(1 - ((t - .7) / .3) ** 2, 0, 1))); q = np.clip(1 - ((x - 19.5) / np.maximum(wide, .6)) ** 2, 0, 1)
h = np.sqrt(q) * wide; nx, ny, nz = light(blur(h, 1.2, 1.2), 1); s = spec(-.5, -.55, .9, 40) * .9; back = np.exp(-((x - 24) / 5) ** 2 - ((y - 54) / 5) ** 2) * .22; r = .22 + .3 * np.clip(.5 * nz - .4 * ny - .2 * nx, 0, 1) + back
save('drop', (r + s * .9, r * .06 + s * .66, r * .05 + s * .6), blur(((q > 0) & (y > 3) & (y < 67)).astype(float), .8, .8))
