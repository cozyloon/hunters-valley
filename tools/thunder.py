"""The thunder of the storm, in stereo, cut from two real recordings (CC0, see credits.html): a stroke close by with its long roll, and a far one.
Run: python -I tools/thunder.py <folder holding rain-thunder.ogg, sfx100v2_thunder_01.ogg and NenadSimic_-_Muffled_Distant_Explosion.wav> art/sound/rec"""
import sys, glob, os, subprocess, numpy as np
R = 44100; src, out = sys.argv[1], sys.argv[2]; files = {os.path.basename(p): p for p in glob.glob(src + '/**/*.*', recursive=True)}
def read(n): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', files[n], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def still(x, noise, most=.06, N=2048):
    """Takes the rain away: what is no louder than the rain alone in its own band goes down, the rest stays as it was."""
    H, w = N // 4, np.hanning(N); S = lambda y: np.array([np.fft.rfft(y[i:i + N] * w) for i in range(0, len(y) - N, H)]); F = np.sqrt((np.abs(S(noise)) ** 2).mean(0)); X = S(np.pad(x, N)); g = np.clip((np.abs(X) / (F * 1.6) - .9) / 1.6, most, 1)
    for _ in range(2): g = (np.roll(g, 1, 0) + 2 * g + np.roll(g, -1, 0)) / 4; g = (np.roll(g, 1, 1) + 2 * g + np.roll(g, -1, 1)) / 4
    o = np.zeros(len(x) + 2 * N)
    for k, i in enumerate(range(0, len(o) - N, H)): o[i:i + N] += np.fft.irfft(X[k] * g[k], N) * w / 1.5
    return o[N:-N]
def shape(x, f):
    """Weighs the pitches. f: pairs of Hz and dB."""
    n = len(x) + 8192; q = np.maximum(np.fft.rfftfreq(n, 1 / R), 1); return np.fft.irfft(np.fft.rfft(x, n) * 10 ** (np.interp(np.log(q), np.log([a for a, _ in f]), [b for _, b in f]) / 20), n)[:len(x)]
def pitch(x, k): return np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x)
def unit(x): return x / (np.abs(x).max() + 1e-9)
def env(x, a, b): x = x.copy(); p, q = int(a * R), int(b * R); x[:p] *= np.linspace(0, 1, p); x[-q:] *= np.linspace(1, 0, q) ** 1.6; return x
def mix(sec, *L):
    o = np.zeros(int(sec * R))
    for at, x, g in L: a = int(at * R); y = x[:max(0, len(o) - a)] * g; o[a:a + len(y)] += y
    return o
def save(name, l, r, kb, soft):
    m = max(np.abs(l).max(), np.abs(r).max()); x = np.tanh(np.stack([l, r], 1) / m * soft); x = x / np.abs(x).max() * .94
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', f'{out}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
raw = read('rain-thunder.ogg'); near = still(raw[21 * R:], raw[4 * R:20 * R]); far = read('sfx100v2_thunder_01.ogg'); blow = unit(read('NenadSimic_-_Muffled_Distant_Explosion.wav')[:int(3.4 * R)]); T = lambda a, b: near[int((a - 21) * R):int((b - 21) * R)].copy()
# close by the air is torn: the same crack, nearer. What the distance and the rain had taken from the high part is given back
SHARP = [(20, 0), (120, -3), (400, 0), (1500, 7), (4000, 13), (9000, 15), (16000, 4)]; ROLL = [(20, 3), (60, 4), (200, 0), (1200, 0), (3000, -2), (7000, -8), (16000, -20)]
tear = env(unit(shape(T(21.48, 22.62), SHARP)), .002, .75); snap = env(unit(shape(T(22.5, 23.3), SHARP)), .001, .6); roll = lambda a, b, k: env(unit(shape(pitch(T(a, b), k), ROLL)), .12, 2.6); hard = lambda x: unit(np.tanh(x * 3.2)); hiss = lambda x: unit(shape(pitch(x, 1.5), [(20, -50), (900, -30), (2500, 0), (16000, 4)]))
def strike(name, sec, main, body):
    """main: the crack, from the middle. body: the roll, other places of it left and right, so that it goes round the valley."""
    c = mix(sec, *main); glow = lambda x: x * np.exp(-np.arange(len(x)) / R * .75); BRIGHT = [(20, -60), (700, -30), (1500, 2), (4000, 5), (9000, 2), (16000, -10)]; after = lambda a, k, d: mix(sec, (.55 + d, glow(env(shape(pitch(T(22.9 + d, 29 + d), k), BRIGHT), .5, 1.5)), 3.2 / (np.abs(near).max() + 1e-9))); c_l, c_r = after(0, 1, 0), after(0, .97, .09); l, r = (mix(sec, *[(at + (d if s else 0), roll(a, b, k * (1 + (.018 if s else 0))), g) for at, a, b, k, g, d in body]) for s in (0, 1)); save(name, c + l + c_l * .5, c * .96 + r + c_r * .5, 112, 1.9)
low = env(pitch(blow, .62), .002, 2)
strike('strike0', 9.5, [(0, hiss(tear)[:int(.32 * R)] * np.linspace(.2, 1, int(.32 * R)), .35), (.1, hard(tear), .95), (.98, hard(snap), .8), (.12, low, .75)], [(.35, 22.4, 32.5, 1.0, .62, .07)])
strike('strike1', 9.5, [(0, hard(snap), 1), (.055, hiss(tear), .45), (.05, hard(pitch(tear, 1.22)), .6), (.01, low, .9)], [(.2, 23.6, 33, .93, .66, .11)])
strike('strike2', 9.5, [(0, hard(pitch(snap, 1.12)), .7), (.21, hard(pitch(snap, .94)), 1), (.27, hiss(tear), .4), (.5, hard(pitch(tear, .9)), .55), (.2, low, .85)], [(.5, 24.7, 34, .97, .62, .05)])
# far away only the low part comes through, in several slow waves
FAR = [(20, 4), (70, 4), (250, 0), (700, -9), (2000, -30), (16000, -70)]; wave = lambda x, k: env(unit(shape(pitch(x, k), FAR)), .5, 3.2)
for n, L in enumerate(([(0, T(23.5, 36), .86, .8, .16), (1.4, far, .7, .7, .3)], [(0, far, .62, .8, .22), (1.2, T(25.6, 36), .74, .75, .12)])):
    save(f'thunder{n}', *(mix(11.5, *[(at + s * d, wave(x, k * (1 + .02 * s)), g) for at, x, k, g, d in L]) * np.minimum(1, np.linspace(11.5, 0, int(11.5 * R)) / 2) for s in (0, 1)), 80, 1.5)
