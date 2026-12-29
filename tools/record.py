"""Cuts, levels and layers the recorded sounds (all CC0, see vendor/CREDITS.md) into small mono files.
Run: python -I tools/record.py <folder holding the unpacked downloads> art/sound/rec [names to remake, or all]"""
import sys, os, glob, subprocess, numpy as np
R = 32000
src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]; os.makedirs(out, exist_ok=True); cache = {}
def read(name):
    if name not in cache:
        f = [p for p in glob.glob(src + '/**/' + name, recursive=True)][0]
        cache[name] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    return cache[name]
def cut(name, a=0, b=None): x = read(name); return x[int(a * R):int(b * R) if b else len(x)].copy()
def pitch(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x)
def eq(x, *bands):
    """bands: (from Hz, to Hz, dB), with soft edges."""
    n = len(x) + 4096; X = np.fft.rfft(x, n); f = np.maximum(np.fft.rfftfreq(n, 1 / R), 1); g = np.zeros(len(f))
    for a, b, db in bands: g += db / (1 + (a / f) ** 6) / (1 + (f / b) ** 6)
    return np.fft.irfft(X * 10 ** (g / 20), n)[:len(x)]
def onset(x, at=0.12): i = int(np.argmax(np.abs(x) > np.abs(x).max() * at)); return x[max(0, i - 40):]
def end(x, sec): m = int(sec * R); x = x[:m] if len(x) > m else x; k = min(len(x) // 3, int(0.35 * R)); x[-k:] *= np.linspace(1, 0, k) ** 2; return x
def add(*xs): o = np.zeros(max(map(len, xs))); [o.__setitem__(slice(0, len(x)), o[:len(x)] + x) for x in xs]; return o
def unit(x): return x / np.abs(x).max()
def save(name, x, loud=None, kb=64):
    if only and name.rstrip('0123456789') not in only: return
    x = unit(eq(x, (1, 35, -40)))
    if loud: # bring the body up towards a common loudness, with soft peaks
        e = np.sort(np.abs(x))[::-1][:len(x) // 3]; x = np.tanh(x * min(6, loud / np.sqrt((e ** 2).mean())))
    x = unit(x) * 0.94; x[:32] *= np.linspace(0, 1, 32)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', f'{out}/{name}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
def each(name, xs, **k): [save(f'{name}{i}', x, **k) for i, x in enumerate(xs)]
t = lambda sec: np.arange(int(sec * R)) / R

# Guns: the near microphone gives the crack, the far one the body and the tail, and a low push goes underneath.
def gun(near, far, a, b, deep, sec, tail): c = unit(onset(cut(near, a, a + 1.2))); d = unit(onset(cut(far, b, b + 2.4))); push = np.sin(2 * np.pi * (deep * t(.3) + 1.6 * (1 - np.exp(-t(.3) * 30)))) * np.exp(-t(.3) * 13); body = np.tanh(eq(d, (60, 300, 8), (3000, 16000, -3)) * tail); return end(add(c * .7, body, push * .7), sec)
each('rifle', [gun('L_23P.wav', 'L_17P.wav', .5, .5, 52, 1.9, 9), gun('L_23P.wav', 'L_17P.wav', 4.05, 4.28, 50, 1.9, 9)], loud=.42, kb=80)
each('revolver', [gun('V_27P.wav', 'V_22P.wav', .7, .58, 70, 1.5, 5), gun('V_27P.wav', 'V_22P.wav', 6.1, 5.4, 67, 1.5, 5)], loud=.38, kb=80)
a, b = unit(onset(cut('gunreload1.wav', .1, .26))), unit(onset(cut('gunreload1.wav', 1.24, 1.55)))
def put(sec, *hits): o = np.zeros(int(sec * R)); [o.__setitem__(slice(int(s * R), int(s * R) + len(x)), o[int(s * R):int(s * R) + len(x)] + x * g) for s, x, g in hits]; return o
save('lever0', put(.75, (0, pitch(b, .86), .8), (.27, pitch(a, .8), 1), (.3, pitch(b, 1.1), .5)))
save('cock0', put(.3, (0, pitch(a, 1.25), .7), (.055, pitch(a, 1), 1))); each('insert', [put(.45, (0, pitch(a, 1.4), .45), (.08, pitch(b, k), .9)) for k in (1.15, 1.3)])

# Voices.
each('scream', [end(cut('death*grunts.wav', p, q), 2.2) for p, q in ((14.4, 16.15), (3.92, 6.1), (23.8, 25.7))], loud=.5)
each('hurt', [onset(cut(f'slightscream-{n}.flac'), .05) for n in ('04', '05', '07', '09', '10', '13')], loud=.45)
each('moan', [onset(cut(f'undead-{n}.ogg'), .06) for n in (1, 2, 3, 4)] + [onset(cut(f'zombie-{n}.wav'), .06) for n in (16, 17, 18, 21)], loud=.4)
each('roar', [end(onset(cut('hungry-ghoul_0.ogg', p, q), .06), 2.3) for p, q in ((28.35, 30.4), (26.45, 27.65), (24.88, 25.9), (32, 34.35))], loud=.5)
each('lunge', [onset(cut(f'zombie-{n}.wav'), .06) for n in (4, 6, 10, 12)], loud=.5)
each('die', [onset(cut(f'zombie-{n}.wav'), .06) for n in (1, 9, 15, 19, 20)], loud=.45)

# Steps and blows.
S = [f'Fantozzi-{k}.flac' for k in ('SandL1', 'SandL2', 'SandL3', 'SandR1', 'SandR2', 'SandR3')]; T = [s.replace('Sand', 'Stone') for s in S]
heel = lambda f, d, g: np.sin(2 * np.pi * f * t(.16)) * np.exp(-t(.16) * d) * g
each('earth', [add(eq(unit(pitch(cut(n), .84)), (2200, 16000, -14), (120, 500, 6)), heel(68, 30, .5)) for n in S], kb=48)
each('gravel', [end(onset(cut(f'*gravel_{n}.flac'), .1), .5) for n in ('01', '05', '07', '08', '14', '15')], loud=.3, kb=48)
each('stonestep', [unit(cut(n)) for n in T], kb=48)
each('woodstep', [add(eq(unit(pitch(cut(n), .78)), (1500, 16000, -16)), heel(98, 24, .75), heel(196, 36, .3)) for n in T], kb=48)
each('flesh', [end(onset(cut(f'impactsplat0{n}.mp3.flac')), .7) for n in (3, 4, 5, 7)], kb=48); each('skull', [end(onset(cut(f'impactsplat0{n}.mp3.flac')), .8) for n in (1, 8)], kb=48)
