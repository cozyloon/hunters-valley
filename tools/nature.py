"""Cuts the animals, the weather, and every small sound of the hunt out of real recordings, into small mono files. Licences: see vendor/CREDITS.md.
Run: python -I tools/nature.py <folder holding the unpacked downloads> art/sound/rec [names to remake]"""
import sys, glob, os, subprocess, numpy as np
R = 32000; src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]; rng = np.random.default_rng(11); files = {os.path.basename(p): p for p in glob.glob(src + '/**/*.*', recursive=True)}; cache = {}
def read(n, clean=0):
    k = (n, clean)
    if k not in cache: cache[k] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', files[n], '-ac', '1', '-ar', str(R)] + (['-af', f'afftdn=nr={clean}:nt=w'] if clean else []) + ['-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
    return cache[k]
def cut(n, a=0, b=None, clean=0): x = read(n, clean); return x[int(a * R):int(b * R) if b else len(x)].copy()
def pitch(x, k): return np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x)
def band(x, lo=0, hi=1e9):
    n = len(x) + 4096; X = np.fft.rfft(x, n); f = np.maximum(np.fft.rfftfreq(n, 1 / R), 1); return np.fft.irfft(X / (1 + (lo / f) ** 6) ** .5 / (1 + (f / hi) ** 6) ** .5, n)[:len(x)]
def unit(x): return x / (np.abs(x).max() + 1e-9)
def on(x, at=.06): i = int(np.argmax(np.abs(x) > np.abs(x).max() * at)); return x[max(0, i - 60):]
def fade(x, a=.004, b=.06): x = x.copy(); p, q = min(len(x) // 3, int(a * R)), min(len(x) // 2, int(b * R)); x[:p] *= np.linspace(0, 1, p); x[-q:] *= np.linspace(1, 0, q) ** 1.5; return x
def mix(sec, *L):
    o = np.zeros(int(sec * R))
    for at, x, g in L: a = int(at * R); y = x[:max(0, len(o) - a)] * g; o[a:a + len(y)] += y
    return o
def loop(x, sec, over): """The end flows into the beginning."""; n, k = int(sec * R), int(over * R); y = x[:n + k].copy(); u = np.linspace(0, 1, k); y[:k] = y[:k] * np.sqrt(u) + y[n:n + k] * np.sqrt(1 - u); return y[:n]
def save(name, x, peak=.94, kb=64, soft=1.0, raw=False):
    if only and name.rstrip('0123456789') not in only: return
    x = unit(x)
    if soft > 1: x = unit(np.tanh(x * soft))
    if not raw: x = fade(x)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kb}k', f'{out}/{name}.mp3'], input=(x * peak).astype(np.float32).tobytes(), check=True)
def each(name, L, **k): [save(f'{name}{i}', x, **k) for i, x in enumerate(L)]

# --- animals ---
each('bark', [on(band(cut(f, a, b), 180)) for f, a, b in (('dog_barking_mono.wav', .5, .8), ('Dog Bark 1.wav', 0, .2), ('dog_barking_mono.wav', 0, .3), ('dog_barking_mono.wav', 1.1, 1.45), ('Dog.wav', .05, .5))], soft=1.6)
each('growl', [on(mix(1.1, (0, pitch(cut(a), .82), 1), (.42, pitch(cut(b), .78), .8))) for a, b in (('dog-growl.flac', 'dog-grumble.flac'), ('dog-snarl.flac', 'dog-growl.flac'), ('dog-grumble.flac', 'dog-snarl.flac'))], soft=1.4)
each('whine', [band(cut('Sad Dog.wav', .68, 2.72, 12), 300, 5000), mix(2.0, (0, band(cut('Sad Dog.wav', 3.15, 3.75, 12), 300, 5000), 1), (.7, pitch(band(cut('Sad Dog.wav', .68, 1.6, 12), 300, 5000), .95), .8)), band(cut('Sad Dog 1.wav', 1.74, 2.75, 12), 200, 5000)], soft=1.5)
k1 = band(cut('chicken.wav', 0, None, 18), 350, 9000); k2 = band(cut('Chicken Sound Effect.ogg'), 250); cackle, cluck = on(k2[int(2.02 * R):int(2.5 * R)]), [k2[int(a * R):int((a + .14) * R)] for a in (.2, 1.08, 1.31, 1.55, 1.78)]
each('hens', [mix(2.1, (0, unit(k1[int(a * R):int((a + 2.1) * R)]), .55), *[(at, unit(pitch(c, p)), g) for at, c, p, g in S]) for a, S in ((.2, [(.02, cackle, 1, 1), (.52, cluck[1], 1.05, .6), (.74, cluck[2], 1, .7), (.95, cackle, 1.12, .8), (1.5, cluck[4], 1.1, .6)]), (3.1, [(.02, cluck[0], 1.1, .8), (.2, cluck[3], 1.05, .8), (.42, cackle, .94, 1), (1.0, cackle, 1.08, .75), (1.55, cluck[2], 1, .6)]), (6.2, [(.02, cackle, 1.06, .9), (.4, cackle, .97, 1), (.95, cluck[1], 1.1, .7), (1.15, cluck[4], 1.02, .7), (1.4, cackle, 1.15, .6)]))])
each('hencry', [mix(1.9, *[(at, fade(unit(pitch(cackle, p)), .01, .15), g) for at, p, g in S]) for S in ([(.0, .78, 1), (.62, .7, .7), (1.2, .62, .45)], [(.0, .84, .9), (.45, .74, .9), (1.12, .66, .45)])])
each('frog', [band(cut('frogs.ogg', a, b, 14), 400, 5000) for a, b in ((.28, .7), (.78, 1.28), (1.86, 2.84))])
each('owl', [band(cut('owl1.ogg', 0, 4.4, 14), 110, 3000), band(cut('owl2.wav', 0, 3.3, 14), 300, 2500), band(cut('owl2.wav', 13.3, 16.3, 14), 300, 2500)], soft=1.6)
each('neigh', [band(cut('horse.ogg', .04, 2.2, 8), 200)], soft=1.4)
each('koel', [band(cut('koel.mp3', a, b, 14), 900, 7000) for a, b in ((61.65, 62.3), (64.38, 65.0), (68.48, 69.16), (75.74, 76.46))]); each('coucal', [band(cut('coucal.wav', a, b, 16), 250, 2500) for a, b in ((2.0, 4.6), (16.28, 18.8), (27.2, 29.85))]); each('lapwing', [band(cut('lapwing.oga', a, b, 14), 1300, 9000) for a, b in ((4.42, 5.4), (6.5, 7.52), (12.4, 13.34))]); each('robin', [band(cut('robin.wav', a, b, 16), 1600, 7500) for a, b in ((7.0, 9.6), (13.0, 15.6), (27.66, 30.1))])
g = cut('grasshopper.ogg', 0, None, 10); c = lambda a, b: band(cut('cricketsounds090613_0.mp3', a, b, 14), 2200)
each('cricket', [mix(1.9, (0, g, 1)), c(1.98, 4.3), c(7.0, 9.1)]); save('crickets0', loop(c(0, 30), 14, 2.5), kb=80, raw=True); save('hornets0', loop(np.tanh(unit(pitch(band(cut('bees.opus', 4.7, 10.1, 8), 120), 1.12)) * 1.8), 3.9, .8), raw=True)

# --- weather ---
save('rain0', loop(band(cut('3.ogg', 4, 20), 90), 12, 3), kb=80, raw=True); th = cut('rain-thunder.ogg', 21.3, 32.6, 10)
each('thunder', [fade(band(th, 28, 900), .02, 3.5), fade(pitch(band(cut('sfx100v2_thunder_01.ogg'), 28, 1600), .8), .01, .8)], soft=1.5)

# --- the hunter's things ---
each('dry', [on(cut('switch_02.ogg', 0, .3))]); each('case', [mix(.55, (0, unit(pitch(on(cut(a)), 1.7)), 1), (.13, unit(pitch(on(cut(b)), 1.9)), .5), (.22, unit(pitch(on(cut(a)), 2.0)), .25)) for a, b in (('metal-small1.wav', 'metal-small2.wav'), ('metal-small3.wav', 'metal-small1.wav'))])
each('swing', [on(cut(f'swosh-{n}.flac'), .03) for n in ('03', '11', '19', '27')], soft=2); each('bow', [mix(.6, (0, unit(on(cut('spring_05.ogg'))), .45), (0, unit(on(cut('wooden_02.ogg'))), .7), (.01, unit(on(cut('swosh-11.flac'), .03)), .7))])
cl = lambda n: unit(band(cut(n), 250, 9000)); save('bandage0', mix(2.8, (0, unit(cut('Velcro_02.wav')), .35), (.5, cl('Cloth_01.wav'), .9), (1.1, cl('cloth.wav'), .8), (1.55, cl('Cloth_03.wav'), .9), (2.1, cl('cloth-heavy.wav'), .8)))
each('pick', [on(cut(f)) for f in ('sfx100v2_items_01.ogg', 'sfx100v2_items_02.ogg', 'armor-light.wav')]); h = cut('heartbeat.mp3_.flac', .12, .75); save('heart0', h)
b1, b2, gb = unit(cut('breath.ogg')), unit(cut('breath_02.ogg')), unit(cut('ghostbreath.flac', .15, 3.2)); save('pant0', np.roll(mix(4.4, *[(i * 1.1 + d, unit(fade(pitch(x, p * (1 + rng.uniform(-.05, .05))), .06, .12)), v) for i in range(4) for d, x, p, v in ((0.05, b2, .75, .6), (.5, b1, 1.05, 1))]), 0), raw=True)

# --- what is hit, broken and thrown ---
each('thud', [mix(.7, (0, unit(on(pitch(cut(a), .8))), 1), (.05, cl('cloth-heavy.wav'), .3)) for a in ('slam_02.ogg', 'slam_03.ogg', 'hit_04.ogg')], soft=1.3); each('mStone', [on(cut(f, 0, .8)) for f in ('bfh1_rock_hit_01.ogg', 'bfh1_rock_breaking_01.ogg', 'bfh1_rock_breaking_03.ogg')], soft=3); each('mWood', [on(cut(f'bfh1_wood_hit_0{n}.ogg')) for n in (1, 2, 3)], soft=1.3); each('mEarth', [mix(.45, (0, unit(on(band(pitch(cut(a), .85), 0, 1400))), 1), (.02, unit(on(cut(b))), .3)) for a, b in (('hit_04.ogg', 'sfx100v2_stones_01.ogg'), ('slam_04.ogg', 'sfx100v2_stones_02.ogg'), ('hit_03.ogg', 'sfx100v2_stones_03.ogg'))])
each('glass', [on(mix(.7, (0, unit(on(cut(f'bfh1_glass_hit_0{1 + n % 2}.ogg'))), .7), (.04, unit(on(cut(f'bfh1_glass_falling_0{n + 1}.ogg'))), .8))) for n in range(4)]); save('smash0', on(cut('glass_breaking.wav'))); save('smash1', mix(1.1, (0, unit(on(cut('bfh1_glass_breaking_02.ogg'))), 1), (.12, unit(on(cut('bfh1_glass_falling_02.ogg'))), .5)))
d = [unit(on(cut(f'dishes_0{n}.ogg'))) for n in (1, 2, 3, 4)]; f = [unit(on(cut(f'bfh1_metal_falling_0{n}.ogg'))) for n in (1, 2, 3)]; each('tins', [mix(1.5, (0, d[i], .9), (.05, f[i], .6), (.28, d[i + 1], .8), (.5, f[(i + 1) % 3], .5), (.62, d[(i + 2) % 4], .6), (.9, d[i], .35)) for i in (0, 1, 2)])
x = cut('NenadSimic_-_Muffled_Distant_Explosion.wav', 0, 3.6); save('boom0', mix(3.6, (0, unit(on(cut('explosion.ogg'))), .8), (.01, unit(x), 1)), soft=1.8, kb=80); each('splash', [mix(1.3, (0, unit(on(cut(a))), 1), (.1, unit(on(cut(b))), .7)) for a, b in (('splash_01.ogg', 'splash_07.ogg'), ('splash_02.ogg', 'splash_11.ogg'))], soft=3)

# --- the demons: real throats, breath and wet things, slowed, layered and answered ---
sc = [unit(on(cut(f'scream_0{n}.ogg'))) for n in (1, 2)]; mo = lambda n: unit(on(cut(f'monster_{n}.ogg'))); each('shriek', [mix(1.7, (0, pitch(sc[i], .8), 1), (.02, pitch(sc[1 - i], .57), .6), (.05, pitch(mo('17'), .8), .35)) for i in (0, 1)], soft=1.5); each('hiss', [mix(1.0, (0, unit(fade(pitch(cut(a), .62), .05, .25)), 1), (.1, pitch(b1, .9), .4)) for a in ('attack_03.ogg', 'attack_04.ogg')])
n = unit(cut('nose.ogg')); save('sniff0', mix(1.4, (0, pitch(n, 1.05), .7), (.36, pitch(n, 1.2), .85), (.66, pitch(n, .9), 1))); sl = lambda k: unit(on(cut(f'slime_{k}.ogg'))); each('squelch', [mix(1.1, (0, pitch(sl(a), .8), 1), (.22, pitch(sl(b), .7), .8), (.5, pitch(sl(c), .9), .5)) for a, b, c in (('01', '05', '03'), ('08', '02', '07'), ('10', '12', '14'))], soft=3.5)
save('whisper0', loop(mix(12, *[(i * 1.05, fade(pitch(gb, p), .7, .9), v) for i, (p, v) in enumerate([(.72, .9), (.95, .5), (.62, .8), (1.1, .4), (.8, .9), (.7, .6), (.92, .6), (.66, .9)])]), 7.4, 1.6), raw=True); go = unit(on(cut('gong_02.ogg'))); low = band(pitch(go, .42), 30, 900)
save('sight0', mix(3.2, (0, fade(pitch(gb, .95), 1.0, .5)[:int(1.2 * R)], .7), (.95, unit(low), 1), (1.1, fade(pitch(gb, .7), .3, 1), .35))); save('sightout0', mix(1.9, (0, fade(unit(band(pitch(go, .55), 30, 1200)), .01, .8), .9), (.05, fade(pitch(gb[::-1], 1.6), .1, .8), .5)))
