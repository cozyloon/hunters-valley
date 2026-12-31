"""The voices of Mohini and Kalu Kumaraya, and his blade. Nobody spoke them: the throat is worked out here (pulses of the vocal folds through the shapes of a mouth), with recorded breath and metal (CC0, see vendor/CREDITS.md) over it.
Run: python -I tools/spirits.py <folder holding the unpacked downloads> art/sound/rec"""
import sys, glob, os, subprocess, numpy as np
R = 32000; src, out = sys.argv[1:3]; files = {os.path.basename(p): p for p in glob.glob(src + '/**/*.*', recursive=True)}; rng = np.random.default_rng(5)
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', files[n], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
unit = lambda x: x / (np.abs(x).max() + 1e-9)
pitch = lambda x, k: np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x)
def curve(p, n): t = np.arange(n) / R; return np.interp(t, [a for a, _ in p], [b for _, b in p])
def smooth(x, sec): k = max(3, int(sec * R)) | 1; w = np.hanning(k); return np.convolve(np.pad(x, k // 2, 'edge'), w / w.sum(), 'valid')
def slow(n, hz): m = int(n / R * hz) + 4; return np.interp(np.arange(n) / R * hz, np.arange(m), rng.standard_normal(m))
def mouth(x, forms):
    """x through moving resonances, one after another in blocks of 5 ms. forms: [(curve of Hz, width Hz, strength)]"""
    o = np.zeros(len(x))
    for f, bw, g in forms:
        a = b = 0.; y = np.empty(len(x)); r = np.exp(-np.pi * bw / R); c = 2 * r * np.cos(2 * np.pi * f / R); k = (1 - r) * 2.2; r2 = r * r
        for i in range(len(x)): v = k * x[i] + c[i] * a - r2 * b; b = a; a = v; y[i] = v
        o += y * g
    return o
def voice(sec, f0, loud, vowel, breath=.25, rough=.012):
    """f0, loud: [(second, value)]. vowel: [(second, (F1, F2, F3))]."""
    n = int(sec * R); f = smooth(curve(f0, n), .03) * (1 + rough * slow(n, 38) + .010 * slow(n, 6)); e = np.maximum(smooth(curve(loud, n), .02), 0) * (1 + .06 * slow(n, 30)); ph = np.cumsum(f / R); u = ph % 1
    g = np.where(u < .62, np.sin(np.pi * u / .62) ** 2 * (1 - .35 * u), 0); g = np.diff(g, prepend=0) * R / np.maximum(f, 60) * .16; noise = rng.standard_normal(n); noise = noise - np.roll(noise, 1) * .55; x = g + noise * breath * (.35 + .65 * (u < .62))
    F = [smooth(curve([(t, v[i]) for t, v in vowel], n), .05) for i in range(3)]; y = mouth(x * e, [(F[0], 80, 1.), (F[1], 110, .62), (F[2], 170, .32), (np.full(n, 3700.), 260, .16)]); return y * (.5 + .5 * np.minimum(1, e * 3))
def room(x, wet=.2, sec=.9): n = int(sec * R); n += (len(x) + n) % 2; ir = rng.standard_normal(n) * np.exp(-np.arange(n) / R * 6.5); ir = smooth(ir, .0002); y = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n)); return np.concatenate([x, np.zeros(n)]) + unit(y)[:len(x) + n] * wet * np.abs(x).max()
def save(name, x, peak=.94, soft=1.2):
    x = unit(np.tanh(unit(x) * soft)); e = np.convolve(np.abs(x), np.ones(800) / 800, 'same'); last = int(np.nonzero(e > .003)[0][-1]); x = x[:last + 1]; k = int(.08 * R); x[-k:] *= np.linspace(1, 0, k); x[:120] *= np.linspace(0, 1, 120); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', f'{out}/{name}.mp3'], input=(x * peak).astype(np.float32).tobytes(), check=True); print(name, round(len(x) / R, 2))
def over(*L): n = max(int(at * R) + len(x) for at, x, _ in L); o = np.zeros(n); [o.__setitem__(slice(int(at * R), int(at * R) + len(x)), o[int(at * R):int(at * R) + len(x)] + x * g) for at, x, g in L]; return o
air = unit(read('breath_02.ogg')); air2 = unit(read('breath.ogg'))
UH, HU, OO, AA, EE = (640, 1250, 2750), (560, 1400, 2800), (400, 950, 2650), (880, 1450, 2900), (480, 2100, 3000)
def weep(k):
    """Breath caught in short steps, then a long falling cry with a tremble in it."""
    top = [392, 430, 360][k]; steps = [4, 3, 5][k]; f, e, t = [(0, top)], [(0, 0)], .05
    for i in range(steps): p = top * (1.12 - .055 * i); f += [(t, p * 1.06), (t + .1, p * .93)]; e += [(t, .05), (t + .035, .8 - .06 * i), (t + .1, .35), (t + .15, .02)]; t += .19 + .02 * i
    f += [(t + .05, top * .98), (t + .3, top * 1.1), (t + .8, top * .84), (t + 1.35, top * .66)]; e += [(t, .03), (t + .12, .75), (t + .5, .85), (t + 1.0, .4), (t + 1.4, 0)]; sec = t + 1.5; n = int(sec * R)
    v = voice(sec, f, e, [(0, HU), (t, UH), (t + .4, OO), (sec, OO)], .3, .016); v *= 1 + .22 * np.sin(2 * np.pi * 6.1 * np.arange(n) / R + k) * np.clip((np.arange(n) / R - t) * 3, 0, 1); return room(over((0, unit(v), 1), (sec - .15, unit(pitch(air, 1.5))[:int(.7 * R)], .16)), .16)
for k in range(3): save(f'weep{k}', weep(k))
def wail(k): top = [760, 690][k]; v = voice(2.3, [(0, top * .55), (.22, top), (.9, top * 1.13), (1.5, top * .9), (2.3, top * .5)], [(0, 0), (.08, .7), (.5, 1), (1.3, .8), (2.2, 0)], [(0, OO), (.25, AA), (1.2, AA), (2.3, OO)], .42, .035); w = voice(2.3, [(0, top * .28), (.3, top * .5), (1.2, top * .52), (2.3, top * .24)], [(0, 0), (.1, .5), (.9, .9), (2.2, 0)], [(0, OO), (.3, AA), (2.3, OO)], .5, .06); return room(over((0, unit(v), 1), (0.03, unit(w), .5)), .3, 1.3)
for k in range(2): save(f'wail{k}', wail(k), soft=1.8)
LO = lambda v: (v[0] * .84, v[1] * .84, v[2] * .86)
def laugh(k):
    """Slow, from deep in the chest, each beat lower than the one before."""
    f, e, t = [(0, 118)], [(0, 0)], .05
    for i in range([6, 4][k]): p = [128, 104][k] * (1.06 - .06 * i); f += [(t, p * 1.1), (t + .15, p * .86)]; e += [(t, .03), (t + .04, .95 - .08 * i), (t + .14, .3), (t + .2, .01)]; t += [.235, .31][k] + .014 * i
    sec = t + .5; return room(unit(voice(sec, f, e, [(0, LO(AA)), (t * .6, LO(UH)), (sec, LO(OO))], .3, .03)), .3, 1.2)
for k in range(2): save(f'laugh{k}', laugh(k), soft=1.6)
# breath drawn in, then let out over the whole width of the mouth
x = unit(air2)[::-1]; save('inhale0', over((0, unit(pitch(x, 1.15))[:int(.95 * R)] * np.linspace(.1, 1, min(int(.95 * R), len(pitch(x, 1.15)))), 1)))
n = int(1.9 * R); h = rng.standard_normal(n); e = curve([(0, 0), (.12, 1), (.9, .8), (1.9, 0)], n); h = mouth(h * e, [(curve([(0, 700), (1.9, 420)], n), 260, 1), (curve([(0, 1500), (1.9, 1050)], n), 420, .8), (np.full(n, 3100.), 900, .5)]); save('exhale0', over((0, unit(h), 1), (0, unit(pitch(air, .7))[:n], .6)))
# steel through the air, and steel that rings as it is drawn or strikes
for i, (a, b) in enumerate((('metal_03.ogg', 1.5), ('metal_07.ogg', 1.3))): m = unit(pitch(unit(read(a)), b)); m = m[int(np.argmax(np.abs(m) > .05)):]; n = int(.45 * R); s = mouth(rng.standard_normal(n) * curve([(0, 0), (.16, 1), (.28, .5), (.45, 0)], n), [(curve([(0, 1500), (.18, 3600), (.45, 1700)], n), 700, 1), (curve([(0, 700), (.2, 1500), (.45, 700)], n), 500, .7)]); save(f'blade{i}', over((0, unit(s), 1), (.1, m[:int(.9 * R)], .22)))
