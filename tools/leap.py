"""The short effort in the voice of a hunter who jumps: a push of breath and voice, softer and lower than pain, with the breath let out after it.
Voices: "15 vocal male strain/hurt/pain/jump sounds"; breath: "80 CC0 creature SFX" (both CC0).
Run: python -I tools/leap.py <folder holding the unpacked downloads> art/sound/rec"""
import sys, glob, subprocess, numpy as np
R = 32000; src, out = sys.argv[1:3]
def read(name): f = glob.glob(src + '/**/' + name, recursive=True)[0]; return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def pitch(x, k): n = int(len(x) / k); return np.interp(np.arange(n) * k, np.arange(len(x)), x)
def band(x, a, b): n = len(x) + 4096; q = np.maximum(np.fft.rfftfreq(n, 1 / R), 1); return np.fft.irfft(np.fft.rfft(x, n) / (1 + (a / q) ** 4) / (1 + (q / b) ** 4), n)[:len(x)]
def soft(x, a, b): x = x.copy(); n, m = int(a * R), min(len(x) // 2, int(b * R)); x[:n] *= np.linspace(0, 1, n) ** 1.3; x[-m:] *= np.linspace(1, 0, m) ** 1.6; return x
unit = lambda x: x / np.abs(x).max(); breath = unit(band(read('breath.ogg'), 350, 5200)); top = int(np.argmax(np.convolve(np.abs(breath), np.ones(3200), 'same')))
# take, from, to (seconds), how much lower, how bright, how much breath
for i, (n, a, b, k, f, h) in enumerate([('01', .10, .36, .80, 2300, .10), ('03', .14, .40, .84, 2100, .08), ('08', .115, .36, .76, 2500, .11), ('11', .07, .28, .74, 2200, .12), ('12', .10, .32, .86, 1900, .14), ('14', .17, .46, .80, 2000, .10)]):
    v = unit(soft(band(pitch(read(f'slightscream-{n}.flac')[int(a * R):int(b * R)], k), 90, f), .016, .13)); w = soft(breath[max(0, top - 4000):top + 7000], .15, .18); at = int(len(v) * .35); x = np.zeros(max(len(v), at + len(w))); x[:len(v)] += v; x[at:at + len(w)] += unit(w) * h
    x = unit(np.tanh(x * 1.15)) * .8; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', f'{out}/leap{i}.mp3'], input=x.astype(np.float32).tobytes(), check=True)
