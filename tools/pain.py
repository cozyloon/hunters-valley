"""What a wounded, poisoned or burning hunter sounds like, and the fire on their clothes, as small mono files.
Voices: "Grunts: male death and pain" and "15 vocal male strain/hurt/pain/jump sounds"; coughs: "80 CC0 creature SFX" (all CC0). The fire is made here.
Run: python -I tools/pain.py <folder holding the unpacked downloads> art/sound/rec"""
import sys, glob, subprocess, numpy as np
R = 32000; src, out = sys.argv[1:3]
def read(name): f = glob.glob(src + '/**/' + name, recursive=True)[0]; return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def soft(x, a=.012, b=.12): x = x.copy(); n, m = int(a * R), min(len(x) // 3, int(b * R)); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m) ** 1.5; return x
def level(x, to=.13, top=.9): k = np.sort(np.abs(x))[::-1][:len(x) // 3]; x = np.tanh(x * min(8, to * 2 / np.sqrt((k ** 2).mean()))); return x / np.abs(x).max() * top
def low(x, f): n = len(x) + 4096; q = np.fft.rfftfreq(n, 1 / R); return np.fft.irfft(np.fft.rfft(x, n) / (1 + (q / f) ** 4), n)[:len(x)]
def save(name, x, kb=64): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', f'{out}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
g = read('death_pain_grunts.wav')
# through clenched teeth: the highs are taken down a little
for i, (a, b) in enumerate([(.48, 1.82), (27.58, 28.5), (31.52, 32.5), (44.92, 45.85), (47.38, 48.8), (6.92, 7.45)]): save(f'groan{i}', level(low(soft(g[int(a * R):int(b * R)]), 4200)))
for i, n in enumerate(('02', '03', '06', '14', '15')): save(f'sear{i}', level(soft(read(f'slightscream-{n}.flac')), .17))
c = [soft(read(f'cough_0{i}.ogg'), .004, .06) for i in (1, 2, 3)]; gap = lambda s: np.zeros(int(s * R))
for i, x in enumerate([np.concatenate([c[0], gap(.07), c[1] * .8]), c[2], np.concatenate([c[1], gap(.05), c[0] * .9, gap(.12), c[1] * .6])]): save(f'cough{i}', level(low(x, 5200)))
# fire on cloth: a low flutter, a breath of hiss, and small cracks. Its end runs into its beginning
r = np.random.default_rng(5); n, f = 4 * R, int(.4 * R); t = np.arange(n + f) / R; w = r.standard_normal(n + f); slow = low(np.abs(low(r.standard_normal(n + f), 9)), 14); slow /= slow.max()
x = low(w, 260) * 2.4 * (.35 + slow) + (low(w, 2600) - low(w, 700)) * .5 * (.25 + slow)
for _ in range(110): p = r.integers(0, n - 1000); k = r.uniform(.15, 1) ** 2; m = r.integers(120, 700); x[p:p + m] += r.standard_normal(m) * np.exp(-np.arange(m) / (m / 5)) * k * 1.6
x[:f] = x[:f] * np.linspace(0, 1, f) + x[n:n + f] * np.linspace(1, 0, f); save('blaze0', level(x[:n], .1, .8))
