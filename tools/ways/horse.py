# Makes art/ways/horse.* of the free model "Horse" by MAXDESIGN-3D (CC BY 4.0): python -I tools/ways/horse.py horse.glb art/ways
# The harness is made here: every strap is cut from the body's own outline, so that it lies on the coat and moves with it.
import sys, json, struct, io
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; T = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or np.dtype(T).itemsize * k
    return np.stack([np.frombuffer(B, T, k, o + s * q) for q in range(a['count'])]).astype('f8' if T == '<f4' else 'i8')
def mesh(i):
    p = J['meshes'][i]['primitives'][0]; a = p['attributes']; return [acc(a[k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0')] + [acc(p['indices']).ravel().reshape(-1, 3)]
P, N, U, S, W, I = mesh(0); nj = len(J['skins'][0]['joints']); joint = {J['nodes'][j]['name'].rsplit('_', 1)[0]: k for k, j in enumerate(J['skins'][0]['joints'])}
parts = [(P, N, U, S, W, np.zeros(len(P)), np.zeros((len(P), 2)), I)]
# mane and tail: how far across the lock and how far down it
p, nn, u, s, w, i = mesh(1); hair = [p, nn, np.zeros((len(p), 2)), s, w, np.where(p[:, 2] > 40, 2, 3), np.stack([(u[:, 0] + 2.5) / 9, u[:, 1]], 1), i]
for tail in (0, 1):
    m = (p[:, 2] < 40) == bool(tail); c = np.corrcoef(p[m, 1], u[m, 1])[0, 1]; print('tail' if tail else 'mane', 'height against v', c.round(2))
    if c > 0: hair[6][m, 1] = 1 - hair[6][m, 1]
parts.append(hair)

def skin_at(q):
    d = ((P[None] - q[:, None]) ** 2).sum(2); k = d.argmin(1); return S[k], W[k]
def ribbon(L, X, wide, lift, closed, side=None):
    """L: points on the coat; X: the way out of it at each; side: along the strap's width."""
    m = len(L); T = np.roll(L, -1, 0) - np.roll(L, 1, 0)
    if not closed: T[0], T[-1] = L[1] - L[0], L[-1] - L[-2]
    T /= np.linalg.norm(T, axis=1, keepdims=True); D = np.cross(T, X); D /= np.linalg.norm(D, axis=1, keepdims=True); ring = [(-.5, 0), (-.5, 1), (.5, 1), (.5, 0)]; V, NN = [], []
    for a, h in ring: V.append(L + D * wide * a + X * lift * h); q = D * np.sign(a) * .6 + X * (1 if h else -.4); NN.append(q / np.linalg.norm(q, axis=1, keepdims=True))
    V, NN = np.concatenate(V), np.concatenate(NN); F = []
    for r in range(3):
        for k in range(m if closed else m - 1): a, c = r * m + k, r * m + (k + 1) % m; d, e = a + m, c + m; F += [(a, c, d), (c, e, d)]
    s, w = skin_at(np.tile(L, (4, 1))); F = np.array(F); f = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); flip = (f * NN[F[:, 0]]).sum(1) < 0; F[flip] = F[flip][:, ::-1]
    parts.append((V, NN, np.zeros((len(V), 2)), s, w, np.ones(len(V)), np.zeros((len(V), 2)), F))
def belt(at, normal, near, wide, lift, m=40):
    """The outline of the body in a plane, pulled tight like a strap."""
    at, nrm = np.array(at, float), np.array(normal, float); nrm /= np.linalg.norm(nrm); d = (P - at) @ nrm; E = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); E = E[d[E[:, 0]] * d[E[:, 1]] < 0]; t = d[E[:, 0]] / (d[E[:, 0]] - d[E[:, 1]]); Q = P[E[:, 0]] + (P[E[:, 1]] - P[E[:, 0]]) * t[:, None]; Q = Q[near(Q)]
    ex = np.array([1., 0, 0]); ey = np.cross(nrm, ex); q = np.stack([(Q - at) @ ex, (Q - at) @ ey], 1); q = q[np.lexsort((q[:, 1], q[:, 0]))]
    def half(L):
        h = []
        for v in L:
            while len(h) > 1 and (h[-1][0] - h[-2][0]) * (v[1] - h[-2][1]) - (h[-1][1] - h[-2][1]) * (v[0] - h[-2][0]) <= 0: h.pop()
            h.append(v)
        return h[:-1]
    h = np.array(half(q) + half(q[::-1])); g = np.concatenate([h, h[:1]]); s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))]); r = np.linspace(0, s[-1], m, endpoint=False); q = np.stack([np.interp(r, s, g[:, k]) for k in (0, 1)], 1)
    for _ in range(2): q = (np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4
    t = np.roll(q, -1, 0) - np.roll(q, 1, 0); o = np.stack([t[:, 1], -t[:, 0]], 1); o /= np.linalg.norm(o, axis=1, keepdims=True); o *= np.sign((o * (q - q.mean(0))).sum(1).mean()); L = at + q[:, :1] * ex + q[:, 1:] * ey; X = o[:, :1] * ex + o[:, 1:] * ey; print('belt', L.min(0).round(), L.max(0).round()); ribbon(L + X * .5, X, wide, lift, True); return L
belt([0, 120, 66], [0, 0, 1], lambda q: q[:, 1] > 60, 7, 1.0)                                  # girth
belt([0, 120, 72], [0, 0, 1], lambda q: q[:, 1] > 138, 15, 2.6)                                # pad on the back
belt([0, 138, 101], [0, .505, .863], lambda q: q[:, 1] > 100, 8, 5.5)                          # collar
belt([0, 178, 148], [0, -.10, .99], lambda q: q[:, 1] > 150, 2.6, .7)                          # behind the ears and under the throat
belt([0, 158, 174], [0, -.82, .57], lambda q: q[:, 2] > 150, 2.6, .7)                          # over the nose
def flank(y, z, s):
    """The outermost point of the coat at a height and a length."""
    t = P[I][:, :, 1:]; a, c, d = t[:, 0], t[:, 1], t[:, 2]; q = np.array([y, z]); X = lambda u, v: u[..., 0] * v[..., 1] - u[..., 1] * v[..., 0]; k = X(c - a, d - a); k = np.where(abs(k) < 1e-9, 1e-9, k); u, v = X(q - a, d - a) / k, X(c - a, q - a) / k; ok = (u >= -.01) & (v >= -.01) & (u + v <= 1.01); x = (P[I][:, 0, 0] * (1 - u - v) + P[I][:, 1, 0] * u + P[I][:, 2, 0] * v)[ok] * s; return x.max() * s
for s in (-1, 1):
    L = np.array([[flank(y, z, s), y, z] for y, z in zip(np.linspace(184, 160, 9), np.linspace(149, 172, 9))]); ribbon(L + [s * .5, 0, 0], np.tile([s, .15, 0.], (9, 1)) / 1.0112, 2.2, .7, False)  # cheek
    m = 18; t = np.linspace(0, 1, m); a = np.array([flank(153, 172, s) + s * .8, 153, 172]); c = np.array([s * 8, 157, 72]); L = a + (c - a) * t[:, None]; L[:, 1] -= 16 * np.sin(np.pi * t) * (1 - .35 * t); L[:, 0] = s * np.maximum(abs(L[:, 0]), np.interp(t, [0, .3, .6, 1], [7, 17, 24, 8])); ribbon(L, np.tile([s * 1., 0, 0], (m, 1)), 1.9, .5, False)  # rein
    V = parts[-1]; tt = np.tile(t, 4); V[3][:] = [joint['Head'], joint['Neck1'], joint['Spine3'], 0]; h = np.clip(1 - tt * 2, 0, 1); e = np.clip(tt * 2 - 1, 0, 1); V[4][:] = np.stack([h, 1 - h - e, e, 0 * h], 1)
off = np.cumsum([0] + [len(q[0]) for q in parts]); P, N, U, S, W, K, H = [np.concatenate([q[k] for q in parts]) for k in range(7)]; I = np.concatenate([q[7] + o for q, o in zip(parts, off)]); W = np.round(W * 255); W[np.arange(len(W)), W.argmax(1)] += 255 - W.sum(1); lo, hi = P.min(0), P.max(0); print(len(P), 'points', len(I), 'faces')
pad = lambda x: x + b'\0' * (-len(x) % 4); put = lambda a, t: pad(a.astype(t).tobytes())
open(f'{out}/horse.bin', 'wb').write(struct.pack('<2I', len(P), I.size) + struct.pack('<6f', *lo, *hi) + put(np.round((P - lo) / (hi - lo) * 65535), '<u2') + put(np.round(np.clip(U, 0, 1) * 65535), '<u2') + put(I, '<u2') + put(np.round(N / np.linalg.norm(N, axis=1, keepdims=True) * 127), 'i1') + put(S, 'u1') + put(W, 'u1') + put(K, 'u1') + put(np.round(np.clip(H, 0, 1) * 65535), '<u2'))
# the movements: standing about, from second 15.2 to 31, and one moment of the gallop with folded front legs, for rearing
A = J['animations'][0]; ch = {(c['target']['node'], c['target']['path']): A['samplers'][c['sampler']] for c in A['channels']}; up = {c: i for i, q in enumerate(J['nodes']) for c in q.get('children', [])}; G = J['skins'][0]['joints']; HZ = 10; T = np.concatenate([np.arange(15.2, 31.01, 1 / HZ), [0.0]])
def track(j, path, rest):
    s = ch.get((j, path))
    if not s: return np.tile(rest, (len(T), 1))
    t, v = acc(s['input'])[:, 0], acc(s['output']); k = np.clip(np.searchsorted(t, T) - 1, 0, len(t) - 2); f = np.clip((T - t[k]) / (t[k + 1] - t[k]), 0, 1)[:, None]; a, c = v[k], v[k + 1]
    if path == 'rotation': c = c * np.where((a * c).sum(1, keepdims=True) < 0, -1, 1)
    r = a + (c - a) * f; return r / np.linalg.norm(r, axis=1, keepdims=True) if path == 'rotation' else r
Q = np.stack([track(j, 'rotation', J['nodes'][j].get('rotation', [0, 0, 0, 1])) for j in G], 1); X = np.stack([track(j, 'translation', J['nodes'][j].get('translation', [0, 0, 0])) for j in G], 1); m = len(T) - 1; hip = joint['Hips']
for k in range(12):  # the end runs into the beginning
    f = (k + 1) / 12; f = f * f * (3 - 2 * f); i = m - 12 + k; a, c = Q[i], Q[0]; r = a + (c * np.where((a * c).sum(1, keepdims=True) < 0, -1, 1) - a) * f; Q[i] = r / np.linalg.norm(r, axis=1, keepdims=True); X[i, hip] += (X[0, hip] - X[i, hip]) * f
IB = acc(J['skins'][0]['inverseBindMatrices']); par = [G.index(up[j]) if up.get(j) in G else 255 for j in G]
open(f'{out}/horse-moves.bin', 'wb').write(struct.pack('<4I', nj, m, HZ, hip) + put(np.array(par), 'u1') + put(IB, '<f4') + put(X[0], '<f4') + put(X[:, hip], '<f4') + put(np.round(Q * 32767), '<i2')); print(nj, 'bones', m, 'moments', {k: v for k, v in joint.items() if k in ('Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftShoulder', 'RightShoulder', 'Neck', 'Head')})
M = J['materials'][0]; tex = lambda i: (lambda v: Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'))(J['bufferViews'][J['images'][J['textures'][i]['source']]['bufferView']])
for name, i, q in (('', M['pbrMetallicRoughness']['baseColorTexture']['index'], 86), ('-relief', M['normalTexture']['index'], 90)):
    a = tex(i); a.resize((1024, 1024), Image.LANCZOS).save(f'{out}/horse{name}.webp', quality=q, method=6); a.resize((512, 512), Image.LANCZOS).save(f'{out}/horse{name}-s.webp', quality=q, method=6)
