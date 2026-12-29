# Composes the game's two pieces of music from recorded instruments (VSCO 2 CE by Sam Gossner, CC0).
# python tools/compose.py <folder with the samples> <folder for the results>   needs numpy and ffmpeg
import sys, os, re, glob, subprocess, numpy as np
R = 44100; src, out = sys.argv[1], sys.argv[2]; rnd = np.random.default_rng(7); N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def load(f):
    d = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(R), '-'], capture_output=True).stdout; a = np.frombuffer(d, 'f4').astype('f8'); k = np.flatnonzero(np.abs(a) > np.abs(a).max() * 0.02); return a[k[0]:k[-1]] / (np.sqrt(np.mean(a[k[0]:k[0] + R * 2] ** 2)) + 1e-6) * 0.1
def pitch(a, guess):
    """The real octave: names differ between instruments, so listen for it."""
    s = a[len(a) // 5:len(a) // 5 + 32768]; f = np.abs(np.fft.rfft(s * np.hanning(len(s)), 131072)); h = lambda m: sum(np.log(f[int(440 * 2 ** ((m - 69) / 12) * k * 131072 / R) - 3:int(440 * 2 ** ((m - 69) / 12) * k * 131072 / R) + 4].max() + 1e-4) for k in (1, 2, 3, 5)); return max((guess, guess + 12), key=h)
def bank(pat, rx, fix=None):
    b = {}
    for f in glob.glob(os.path.join(src, '**', pat), recursive=True):
        m = re.search(rx, os.path.basename(f))
        if m: b.setdefault((N[m[1]] + 12 * int(m[2]) + 12), f)
    r = {}
    for g, f in b.items(): a = load(f); r[g] = a
    if fix is None: v = [pitch(a, g) - g for g, a in r.items()]; fix = 12 if np.median(v) > 6 else 0
    print(pat, len(r), 'notes, octave', fix, 'range', min(r) + fix, max(r) + fix); return {g + fix: a for g, a in r.items()}
S = {'cello': bank('susvib_*.wav', r'susvib_([A-G]#?)(\d)_v'), 'spic': bank('spic_*RR1.wav', r'spic_([A-G]#?)(\d)_'), 'tuba': bank('Tuba3_sus_*', r'sus_([A-G]#?)(\d)_'), 'violin': {}, 'horn': {}}
vf = [f for f in glob.glob(os.path.join(src, '**', 'Violin Section', '**', '*.wav'), recursive=True)]; print(os.path.basename(vf[0]))
S['violin'] = bank(os.path.join('Violin Section', '**', '*.wav') if False else '*' + os.path.basename(vf[0]).split('_')[0] + '*.wav', r'_([A-G]#?)(\d)_') if vf else {}
piano = {int(re.search(r'(\d+)\.wav', f)[1]): f for f in glob.glob(os.path.join(src, '**', 'Player_dyn2_rr1_*.wav'), recursive=True)}; pk = sorted(piano); S['piano'] = {}
for i in pk:
    if i <= 40: S['piano'][21 + i] = load(piano[i])
drum = load(glob.glob(os.path.join(src, '**', 'bdrum_*1.wav'), recursive=True)[0]); timp = load(sorted(glob.glob(os.path.join(src, '**', 'Timpani1_*.wav'), recursive=True))[0]); click = load(glob.glob(os.path.join(src, '**', 'wood_click_*.wav'), recursive=True)[0])
class Piece:
    def __init__(s, sec): s.L = int((sec + 6) * R); s.b = np.zeros((2, s.L)); s.sec = sec
    def put(s, a, t, g, pan):
        i = int(t * R); a = a[:max(0, s.L - i)]; s.b[0, i:i + len(a)] += a * g * np.cos((pan + 1) * np.pi / 4); s.b[1, i:i + len(a)] += a * g * np.sin((pan + 1) * np.pi / 4)
    def note(s, inst, m, t, dur, g=1, pan=0, att=0.6, rel=1.2):
        B = S[inst]; k = min(B, key=lambda q: abs(q - m)); a = B[k]; r = 2 ** ((m - k) / 12) * (1 + rnd.normal() * 0.0012); n = int(dur * R); x = np.arange(int(len(a) / r)) * r; a = np.interp(x, np.arange(len(a)), a)
        if len(a) < n: # bow again under the old bow
            o = int(min(1.2 * R, len(a) * 0.3)); c = a.copy(); fade = np.linspace(0, 1, o)
            while len(c) < n: h = a.copy(); h[:o] *= fade; c[-o:] *= 1 - fade; z = np.zeros(len(c) + len(a) - o); z[:len(c)] = c; z[len(c) - o:] += h; c = z
            a = c
        a = a[:n].copy(); p, q = min(int(att * R), n // 2), min(int(rel * R), n // 2); a[:p] *= np.sin(np.linspace(0, np.pi / 2, p)) ** 2; a[-q:] *= np.cos(np.linspace(0, np.pi / 2, q)) ** 2; s.put(a, t, g, pan)
    def save(s, name, wet=0.55, dark=2600):
        n = int(4.2 * R); t = np.arange(n) / R; ir = rnd.normal(size=(2, n)) * np.exp(-t * 1.55) * np.minimum(1, t * 30); F = np.fft.rfftfreq(1 << int(np.ceil(np.log2(s.L + n))), 1 / R); M = (len(F) - 1) * 2; lp = 1 / (1 + (F / dark) ** 2); o = []
        for c in (0, 1): d = np.fft.rfft(s.b[c], M); h = np.fft.rfft(ir[c], M) * lp / np.sqrt(n) * 1.1; o.append(np.fft.irfft((d * (1 / (1 + (F / 7500) ** 4)) + d * h * wet) * (F > 28), M)[:int(s.sec * R)])
        o = np.array(o); e = np.ones(o.shape[1]); e[:2 * R] = np.linspace(0, 1, 2 * R); e[-5 * R:] *= np.linspace(1, 0, 5 * R); o *= e; o /= np.abs(o).max() / 1.3; o = np.tanh(o) * 0.92; f = os.path.join(out, name + '.mp3')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(R), '-i', '-', '-b:a', '80k', f], input=o.T.astype('f4').tobytes()); print(f, os.path.getsize(f) // 1024, 'KB', 'rms %.3f' % np.sqrt(np.mean(o ** 2)))
D2, A2 = 38, 45
# The menu: a slow lament over a drone. 5 seconds a bar, 16 bars.
P = Piece(84); b = 5.0
for i in range(8): P.note('cello', D2, i * 10, 10.8, 0.52, -0.25, 1.6, 2.2); P.note('tuba', D2 - 12 + (0 if i % 4 != 3 else -2), i * 10, 9.6, 0.34, 0.1, 2.2, 3)
for i, m in enumerate([45, 45, 44, 45, 46, 45, 43, 45]): P.note('cello', m, i * 10 + 0.3, 10.2, 0.42, 0.3, 2, 2.4)
tune = [(2, 62, 3), (5, 65, 2), (7, 64, 1), (8, 61, 4), (13, 57, 3), (16, 62, 3), (19, 65, 1), (20, 69, 3), (23, 67, 1), (24, 65, 2), (26, 64, 4), (32, 70, 3), (35, 69, 1), (36, 65, 2), (38, 62, 2), (40, 63, 3), (43, 62, 1), (44, 61, 4), (50, 57, 2), (52, 62, 8)]
for t, m, d in tune: P.note('cello', m, t * 1.25, d * 1.25 + 0.7, 0.62, 0.05 + rnd.normal() * 0.03, 0.28, 0.9)
for t, m, d in tune[6:]: P.note('violin', m + 12, t * 1.25 + 0.06, d * 1.25 + 0.5, 0.17, 0.45, 0.7, 1.2)
for i in range(16):
    if i % 2 == 0: P.note('piano', [26, 26, 22, 25][i // 2 % 4], i * b, 7, 0.9, -0.3, 0.004, 3)
    if i > 3: P.put(drum, i * b, 0.5, 0); P.put(drum, i * b + 0.62, 0.28, 0.05)
for t, m in [(8.75, 50), (18.75, 53), (28.75, 57), (47.5, 58), (58.75, 49), (70, 50)]: P.note('piano', m, t, 5, 0.38, 0.35, 0.004, 2.5)
P.save('menu')
# In the yard: hardly music. Long low bows, a cluster that leans, and now and then something that walks.
P = Piece(108)
for i, (m, d) in enumerate([(26, 15), (26, 15), (27, 14), (26, 16), (24, 14), (25, 12), (26, 18)]): P.note('tuba', m, i * 14.6, d, 0.62, 0.15, 4, 5)
for t, m, d, g in [(3, 38, 14, .6), (12, 45, 13, .35), (22, 39, 9, .5), (30, 38, 16, .6), (34, 44, 10, .3), (48, 37, 12, .55), (58, 38, 15, .6), (62, 46, 9, .3), (76, 36, 12, .55), (87, 38, 17, .6), (90, 45, 11, .32)]: P.note('cello', m, t, d, g, -0.3, 3.4, 4)
for t, L, g in [(16, (74, 75), .10), (41, (69, 70, 76), .11), (68, (73, 74, 80), .11), (92, (81, 82), .08)]:
    for j, m in enumerate(L): P.note('violin', m, t + j * 1.3, 11 - j, g, -0.5 + j * 0.5, 4.5, 5)
for base in (50, 64):
    for i in range(18):
        if i % 6 != 5: P.note('spic', [38, 38, 39, 38, 45, 38][i % 6] , base + i * 0.72 + rnd.normal() * 0.012, 0.7, 0.10 + 0.13 * np.sin(i / 17 * np.pi), 0.2, 0.002, 0.2)
for t in (9, 9.7, 27, 27.7, 45, 45.7, 63, 63.7, 81, 81.7, 97, 97.7): P.put(drum, t, 0.42 if t % 1 == 0 else 0.24, 0)
for t, m in [(20, 26), (38, 25), (56, 26), (74, 22), (94, 26)]: P.note('piano', m, t, 9, 0.75, -0.35, 0.004, 4)
for t, m in [(24.4, 62), (25.6, 61), (60, 65), (61.4, 62), (85, 58), (86.5, 57)]: P.note('piano', m, t, 5, 0.22, 0.5, 0.004, 2.5)
for t in (33, 33.4, 34.6, 71, 71.3, 72.9): P.put(click, t, 0.10, 0.7)
P.save('yard', wet=0.8, dark=1900)
