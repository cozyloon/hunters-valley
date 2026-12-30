"""Cuts real crow calls into small mono files: a flock that flies up. The recordings are CC BY-SA 4.0 (see vendor/CREDITS.md), and so are the files made here.
Run: python -I tools/crows.py <folder with house.wav, big1.wav and big2.wav> art/sound/rec"""
import sys, subprocess, numpy as np
R = 32000; src, out = sys.argv[1], sys.argv[2]; rng = np.random.default_rng(5)
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{src}/{n}.wav', '-ac', '1', '-ar', str(R), '-af', 'highpass=f=420:p=2,highpass=f=420:p=2,afftdn=nr=14:nt=w', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def calls(x, floor, gap=.09, lead=.03, tail=.09):
    """Every single call: from a little before it rises to a little after it has died away."""
    n = R // 100; e = np.array([x[i:i + n].std() for i in range(0, len(x) - n, n)]); on = np.flatnonzero(e > e.max() * floor); L = []
    for i in on: L[-1].__setitem__(1, i) if L and i - L[-1][1] < gap * 100 else L.append([i, i])
    r = []
    for a, b in L:
        if b - a < 12: continue
        p, q = max(0, a * n - int(lead * R)), min(len(x), (b + 1) * n + int(tail * R)); c = x[p:q].copy(); k, m = int(lead * R), int(tail * R); c[:k] *= np.linspace(0, 1, k) ** 2; c[-m:] *= np.linspace(1, 0, m) ** 2; r.append((p / R, c / np.sqrt(np.sort(c ** 2)[-len(c) // 2:].mean())))
    return r
def pitch(x, k): return np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x)
def far(x, hz):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(X / (1 + (f / hz) ** 4) ** .5, len(x))
def wings(o, at, beats, g, hz):
    """Feathers against the air: a soft push for every beat, quicker at the start."""
    s = at
    for i in range(beats):
        m = int(.075 * R); a = int(s * R)
        if a + m > len(o): break
        w = far(rng.standard_normal(m), hz * rng.uniform(.8, 1.2)); u = np.linspace(0, 1, m); o[a:a + m] += w * np.sin(np.pi * u ** .6) ** 2 * g * rng.uniform(.7, 1.1) * np.exp(-i * .13); s += .088 + i * .003 + rng.uniform(-.008, .008)
H, B = calls(read('house'), .13), calls(read('big1'), .3, .03) + calls(read('big2'), .3, .03)
print(len(H), 'house crow calls', [(round(a, 2), round(len(c) / R, 2)) for a, c in H]); print(len(B), 'large-billed', [(round(a, 2), round(len(c) / R, 2)) for a, c in B])
h = [c for _, c in H]; b = [c for _, c in B]
# when, which call, how high, how loud, how far (Hz): the first bird is the one that saw you, the others answer
FLOCKS = [
    [(.02, h[0], 1, 1, 9e3), (.62, h[1], 1, .95, 9e3), (1.2, h[2], 1, .75, 7e3), (.4, h[8], .93, .5, 5e3), (1.0, h[9], .93, .42, 4e3), (1.9, h[3], 1, .45, 4e3), (1.62, b[0], 1, .3, 3e3)],
    [(.02, h[4], 1, 1, 9e3), (.68, h[5], 1, .9, 9e3), (1.4, h[6], 1, .7, 6e3), (.3, h[10], 1.05, .55, 5e3), (2.15, h[7], 1, .4, 4e3), (1.05, h[12], .95, .4, 4e3)],
    [(.02, h[13], .97, 1, 9e3), (.8, h[14], .97, .9, 8e3), (.42, h[1], 1.07, .5, 5e3), (1.3, h[3], 1.05, .5, 4e3), (1.75, h[11], .96, .45, 4e3), (1.12, b[1], 1, .35, 3e3)],
    [(.02, h[10], 1, 1, 9e3), (.55, h[8], .95, .8, 7e3), (1.18, h[9], .95, .65, 6e3), (.33, h[4], 1.06, .45, 5e3), (1.6, h[5], 1.04, .42, 4e3), (2.2, h[6], 1.02, .35, 4e3)]]
for i, F in enumerate(FLOCKS):
    o = np.zeros(int(3.1 * R)); [wings(o, at, n, .33 * g, hz) for at, n, g, hz in ((.05, 12, 1, 1500), (.16, 14, .8, 1200), (.3, 13, .55, 1000))]
    for at, c, k, g, hz in F: y = far(pitch(c, k), hz) * g; a = int(at * R); y = y[:len(o) - a]; o[a:a + len(y)] += y
    o[-(R // 3):] *= np.linspace(1, 0, R // 3); o = np.tanh(o / np.abs(o).max() * 1.25); o *= .94 / np.abs(o).max()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '80k', f'{out}/crows{i}.mp3'], input=o.astype(np.float32).tobytes(), check=True)
