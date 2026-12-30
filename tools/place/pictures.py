# Makes the pictures of walls, roofs, bark, ground and leaves from free photographs (Poly Haven and ambientCG, both CC0).
# python -I tools/place/pictures.py <folder with the Poly Haven files> <folder with the leaf sets> <folder for the result>
# Surfaces: <name>.webp and <name>-n.webp, 1024 dots, and the same at 512 in small/. Cards: colour on the left half, holes on the right half.
import sys, os, math, random
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from concurrent.futures import ThreadPoolExecutor
SRC, LEAF, OUT = sys.argv[1:4]
os.makedirs(OUT + '/small', exist_ok=True)
src = lambda n: Image.open(f'{SRC}/{n}_1k.jpg')
arr = lambda im: np.asarray(im.convert('RGB'), np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))

# name: photograph, wanted middle colour (as the painted patterns had it, so that all tints in the game still fit), how much of its own colour stays, contrast
SURF = {
  'plaster': ('rough_plasterbrick_05', (168, 156, 134), .55, 1.0),
  'brick': ('broken_brick_wall', (102, 74, 60), .5, 1.0),
  'stone': ('rough_plasterbrick_05', (108, 107, 98), .35, 1.25),
  'block': ('rock_wall_08', (112, 108, 98), .8, 1.1),
  'wood': ('old_planks_02', (95, 84, 70), .9, 1.25),
  'roof': ('roof_07', (92, 64, 44), .8, .95),
  'thatch': ('reed_roof_04', (114, 106, 90), .6, 1.15),
  'tin': ('worn_corrugated_iron', (112, 84, 66), .9, 1.1),
  'bark': ('tree_bark_03', (84, 75, 60), .6, 1.1),
  'palm': ('palm_tree_bark', (108, 98, 84), .8, .9),
  'soil': ('forest_ground_04', (82, 65, 44), .9, 1.0),
  'turf': ('brown_mud_leaves_01', (74, 68, 34), .85, 1.0),
  'path': ('rocky_trail_02', (112, 82, 56), .9, 1.05),
}
def wrap_blur(a, r):
    p = 128; b = np.pad(a, ((p, p), (p, p), (0, 0)), 'wrap'); return arr(pic(b).filter(ImageFilter.GaussianBlur(r)))[p:-p, p:-p]
def surface(k):
    name, want, own, con = SURF[k]; a = arr(src(name + '_diff').resize((1024, 1024), Image.LANCZOS)); n = arr(src(name + '_nor_gl').resize((1024, 1024), Image.LANCZOS))
    if k == 'thatch': a, n = [arr(pic(x[170:]).resize((1024, 1024), Image.LANCZOS)) for x in (a, n)]               # without the ridge at the top
    if k == 'stone': a, n = np.rot90(a), np.rot90(n); n = np.stack([1 - n[..., 1], n[..., 0], n[..., 2]], -1)   # turned, so that it is not seen as the plaster
    if k in ('palm', 'plaster', 'stone', 'bark', 'thatch', 'soil', 'path'): a = a - (wrap_blur(a, 60) - a.mean((0, 1))) * .75   # big light and dark spots would show the repeating
    if k == 'roof': m = np.clip((a[..., 1] - a[..., 0] * 1.0) * 6 + .6, 0, 1)[..., None]; a = a * (1 - m * .45) + a.mean(-1, keepdims=True) * np.array([1.22, .82, .6]) * m * .45   # more clay, less moss
    g = a.mean(-1, keepdims=True); a = g + (a - g) * own; mean = a.mean((0, 1)); a = ((a - mean) * con / np.maximum(mean, .05) + 1) * np.array(want) / 255
    if k in ('thatch', 'soil', 'path', 'palm', 'stone', 'plaster', 'bark'):                                      # the edges meet
        w = 96; t = (np.arange(w) / w * .5 + .5)
        for x in (a, n):
            for ax in (0, 1):
                y = np.moveaxis(x, ax, 0); L, R = y[:w].copy(), y[-w:].copy(); s = t.reshape(-1, 1, 1); y[:w] = L * s + R[::-1] * (1 - s); y[-w:] = R * s[::-1] + L[::-1] * (1 - s[::-1])
    for d, s, qa, qn in (('', 1024, 62, 66), ('small/', 512, 62, 66)):
        pic(a).resize((s, s), Image.LANCZOS).save(f'{OUT}/{d}{k}.webp', quality=qa, method=6); k in ('turf', 'path') or pic(n).resize((s, s), Image.LANCZOS).save(f'{OUT}/{d}{k}-n.webp', quality=qn, method=6)

# --- leaves -------------------------------------------------------------------------------------------------------------
def cut(rgb, a, turn=0, least=900):
    """Single pieces out of a picture of many, each standing with its stalk down."""
    A = np.asarray(a.convert('L')); m = A > 110; seen = np.zeros_like(m); out = []
    small = m[::4, ::4]; H, W = small.shape; mark = np.zeros((H, W), int); n = 0
    for y in range(H):
        for x in range(W):
            if small[y, x] and not mark[y, x]:
                n += 1; st = [(y, x)]; mark[y, x] = n; box = [y, y, x, x]; c = 0
                while st:
                    j, i = st.pop(); c += 1; box = [min(box[0], j), max(box[1], j), min(box[2], i), max(box[3], i)]
                    for J, I in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                        if 0 <= J < H and 0 <= I < W and small[J, I] and not mark[J, I]: mark[J, I] = n; st.append((J, I))
                if c * 16 > least: b = (max(0, box[2] * 4 - 6), max(0, box[0] * 4 - 6), box[3] * 4 + 10, box[1] * 4 + 10); q = rgb.convert('RGB').crop(b); own = Image.fromarray(((mark == n) * 255).astype(np.uint8)).resize((W * 4, H * 4)).filter(ImageFilter.MaxFilter(9)).crop(b); z = np.asarray(a.convert('L').crop(b), np.float32); q.putalpha(Image.fromarray((np.clip((z - 90) * 1.9, 0, 255) * (np.asarray(own) > 0)).astype(np.uint8))); out.append(q.rotate(turn, expand=True) if turn else q)
    return out
def tone(im, mul, sat=1., add=0):
    a = np.asarray(im, np.float32); c = a[..., :3]; g = c.mean(-1, keepdims=True); a = np.dstack([np.clip((g + (c - g) * sat) * np.array(mul) + add, 0, 255), a[..., 3]]); return Image.fromarray(a.astype(np.uint8), 'RGBA')
def leafset(n, turn): r = f'{LEAF}/{n}/LeafSet{n}_1K-JPG_'; return cut(Image.open(r + 'Color.jpg'), Image.open(r + 'Opacity.jpg'), turn)
class Card:
    def __init__(s, w, h, seed): s.im = Image.new('RGBA', (w, h)); s.w, s.h, s.r = w, h, random.Random(seed)
    def stamp(s, L, x, y, size, deg, dark=1., flat=1., pivot=True):
        """A leaf whose stalk is at x, y. deg: 0 is up."""
        k = size / L.height; q = L.resize((max(2, int(L.width * k * flat)), max(2, int(size))), Image.LANCZOS)
        if dark != 1: q = tone(q, (dark, dark, dark * .96))
        if pivot: big = Image.new('RGBA', (q.width, q.height * 2)); big.paste(q, (0, 0)); q = big
        q = q.rotate(-deg, expand=True, resample=Image.BICUBIC); X, Y = int(x - q.width / 2), int(y - q.height / 2)
        if X >= s.w or Y >= s.h or X + q.width <= 0 or Y + q.height <= 0: return
        box = (max(X, 0), max(Y, 0), min(X + q.width, s.w), min(Y + q.height, s.h)); s.im.alpha_composite(q.crop((box[0] - X, box[1] - Y, box[2] - X, box[3] - Y)), box[:2])
    def twig(s, pts, w, col): d = ImageDraw.Draw(s.im); [d.line([a, b], fill=col + (255,), width=max(1, int(w * (1 - i / len(pts) * .7)))) for i, (a, b) in enumerate(zip(pts, pts[1:]))]
    def save(s, name):
        a = np.asarray(s.im, np.float32); A = a[..., 3:] / 255; c = a[..., :3]; W, C = A.copy(), c * A; full = np.zeros_like(c); done = np.zeros_like(A)
        for r in (0, 2, 5, 12, 30, 80):                                                                             # the colour runs on into the holes, so that edges do not turn dark
            if r: f = lambda z: np.asarray(Image.fromarray(np.clip(z, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32); w2 = f(W[..., 0] * 255)[..., None] / 255; c2 = f(C); v = c2 / np.maximum(w2, .004); ok = (w2 > .02)
            else: v, ok = c, A > .6
            new = ok & (done == 0); full = np.where(new, v, full); done = np.where(new, 1, done)
        full = np.where(done == 0, (c * A).sum((0, 1)) / A.sum(), full); two = np.concatenate([full, np.repeat(A * 255, 3, -1)], 1)
        for d, k in (('', 1), ('small/', 2)) if name in ('leaf', 'leaf2', 'frond') else (('small/', 2),): Image.fromarray(two.astype(np.uint8)).resize((s.w * 2 // k, s.h // k), Image.LANCZOS).save(f'{OUT}/{d}{name}.webp', quality=70, method=6)
        print(name, 'covers', round(float(A.mean()), 2))
def branch(c, L, x, y, a, ln, size, dark, n=9, twigs=(58, 48, 36)):
    """A twig with its leaves, those at the back first."""
    r = c.r; pts = []; px, py, d = x, y, a
    for i in range(n + 1): pts.append((px, py)); d += r.uniform(-.16, .16); px += math.sin(d) * ln / n; py -= math.cos(d) * ln / n
    c.twig(pts, size * .07, twigs)
    for i, (X, Y) in enumerate(pts[1:]):
        t = (i + 1) / n
        for s in (-1, 1): c.stamp(r.choice(L), X, Y, size * r.uniform(.75, 1.12) * (1 - .25 * abs(t - .5)), math.degrees(d if i == n - 1 else a) + s * r.uniform(28, 78), dark * r.uniform(.72, 1.18), r.uniform(.5, 1.))
    c.stamp(r.choice(L), *pts[-1], size, math.degrees(d), dark * 1.12)
def crown(name, L, seed, size, S=1024, layers=((14, .50), (15, .70), (15, .9), (9, 1.08))):
    c = Card(S, S, seed); r = c.r
    for k, (n, dark) in enumerate(layers):
        for i in range(n): a = i / n * 6.283 + r.uniform(-.2, .2); d = r.uniform(.03, .23) * S * (1 if k else 1.3); branch(c, L, S / 2 + math.sin(a) * d * .8, S / 2 - math.cos(a) * d * .8, a + r.uniform(-.5, .5), S * r.uniform(.17, .27) * (1 - k * .06), S * size, dark)
    for i in range(26): c.stamp(r.choice(L), S / 2 + r.gauss(0, S * .05), S / 2 + r.gauss(0, S * .05), S * size, r.random() * 360, r.uniform(.7, 1.05), r.uniform(.6, 1))
    c.save(name)
def make_cards():
    mango = [tone(l, (.54, .52, .46), .66) for l in leafset('022', 0)]; heart = [tone(l, (.46, .45, .40), .58) for l in leafset('023', 90)]
    crown('leaf', mango, 5, .092); crown('leaf2', heart, 9, .098, layers=((10, .5), (12, .72), (12, .92), (7, 1.08)))
    blades = cut(src('grass_medium_02_diff'), src('grass_medium_02_alpha')); tall = [b for b in blades if b.height > b.width * 2.2]; tall = [tone(b, (.74, .76, .66), .9) for b in tall]; dry = [tone(b, (.86, .74, .52), .8) for b in tall]
    # a coconut leaf: one rib and the narrow leaflets on both sides of it
    c = Card(512, 1024, 6); r = c.r; strip = min(tall, key=lambda b: abs(b.height / b.width - 11))
    for s in (-1, 1):
        for i in range(96):
            t = i / 96; y = 1012 - t * 900; l = 268 * math.sin(min(1, t * 1.5 + .28) * 1.6) * (1 - t * .5) * r.uniform(.88, 1.06)
            if r.random() < .03: continue
            c.stamp(tone(strip, (.70, .80, .52)) if r.random() > .1 else tone(strip, (1.0, .82, .5)), 256, y, l, s * (66 - t * 26 + r.uniform(-7, 7)), r.uniform(.66, 1.06), max(.6, 40 / (strip.width * l / strip.height)))
    c.twig([(256, 1024), (256, 700), (255, 350), (256, 70)], 15, (112, 100, 60)); c.save('frond')
    # four tufts of grass, one in each corner
    c = Card(1024, 1024, 7); r = c.r
    for q in range(4):
        X, Y = q % 2 * 512, (q // 2 + 1) * 512; one = Card(512, 512, 70 + q)
        for i in range(86 if q < 3 else 60):
            k = i / 86; dead = r.random() < (.16, .3, .22, .6)[q]; h = r.uniform(190, 330 if i % 5 else 480) * (1.06 if q < 3 else .86); x = 256 + r.gauss(0, 82); lean = (x - 256) / 7 + r.uniform(-15, 15); L = r.choice(dry if dead else tall)
            if r.random() < .5: L = L.transpose(Image.FLIP_LEFT_RIGHT)
            one.stamp(L, x, 516, h, lean, .70 + .56 * k + r.uniform(-.08, .08), max(.5, 13 / (L.width * h / L.height)))
        c.im.alpha_composite(one.im, (X, Y - 512))
    c.save('grass')
    # what lies and grows on the ground: 4 x 2 fields: two ferns, two weeds, four fallen leaves, one twig
    c = Card(1024, 1024, 8); r = c.r
    fern = [f for f in cut(src('fern_02_diff'), src('fern_02_alpha')) if f.height > 380]; weed = [w for w in cut(src('weed_plant_02_diff'), src('weed_plant_02_alpha'), least=6000)]
    def field(im, i, pad=8):
        x, y = i % 4 * 256, i // 4 * 512; k = min((256 - pad * 2) / im.width, (512 - pad * 2) / im.height); q = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS); c.im.alpha_composite(q, (x + 128 - q.width // 2, y + 512 - pad - q.height))
    for i, f in enumerate(fern[:2]): field(tone(f, (.78, .74, .66), .8), i)
    broad = sorted(weed, key=lambda w: -abs(w.width / w.height - 1))
    for i, w in enumerate(broad[:2]): w = w if w.height > w.width else w.rotate(-90, expand=True); field(tone(w, (.72, .72, .62), .8), 2 + i)
    fallen = [tone(l, m, s) for l, m, s in zip(leafset('022', 0) + leafset('023', 90)[:2], [(1.0, .60, .36), (.86, .50, .28), (.66, .42, .28), (1.05, .74, .40), (.5, .36, .26), (.8, .62, .3), (.72, .45, .28), (.9, .62, .36)], (.55, .5, .45, .6, .4, .6, .5, .5))]
    for i, l in enumerate(fallen): x, y = i % 4 * 256, 512 + i // 4 * 256; k = min(236 / l.width, 236 / l.height); q = l.resize((int(l.width * k), int(l.height * k)), Image.LANCZOS); c.im.alpha_composite(q, (x + 128 - q.width // 2, y + 128 - q.height // 2))
    c.save('litter')
    # the wall of jungle outside: stems and crowns made of the same leaves
    S = 1024; c = Card(S, S, 8); r = c.r; tuft = Card(256, 256, 3)
    for i in range(16): branch(tuft, mango, 128, 128, i / 16 * 6.283 + r.uniform(-.2, .2), 82, 34, .5 + i / 16 * .5, 6)
    for i in range(11): x = S * (.06 + r.random() * .88); b = r.uniform(-.1, .1) * S; c.twig([(x + b * t * t, S - t * S * r.uniform(.6, .8)) for t in (0, .3, .6, 1)], r.uniform(9, 22), (54, 47, 37))
    for k in range(3):
        for i in range(150):
            j = i % 13; h = (j * .618) % 1; low = i % 3 == 0; a = r.random() * 6.283; d = math.sqrt(r.random()) * S * .16; x = S * r.random() if low else S * (.1 + j / 13 * .8) + math.cos(a) * d; y = S * (.74 + r.random() * .26) if low else S * (.24 + h * .32) + math.sin(a) * d * .8
            c.stamp(tuft.im, x, y, r.uniform(80, 140), r.random() * 360, (.42, .6, .78)[k] * r.uniform(.85, 1.15), pivot=False)
    c.save('wild')
def rocks():
    for k in ('diff', 'nor_gl'):
        im = src('rock_moss_set_01_' + k)
        if k == 'diff': a = arr(im); g = a.mean(-1, keepdims=True); im = pic((g + (a - g) * .7) * np.array([.95, .98, 1.0]))
        for d, s in (('', 1024), ('small/', 512)): im.resize((s, s), Image.LANCZOS).save(f"{OUT}/{d}rock{'' if k == 'diff' else '-n'}.webp", quality=62, method=6)
if __name__ == '__main__' and len(sys.argv) > 4: make_cards()
elif __name__ == '__main__':
    with ThreadPoolExecutor(4) as p: list(p.map(surface, SURF))
    make_cards(); rocks()
