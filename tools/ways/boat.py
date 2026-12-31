# Makes art/ways/boat.* of the free model "Old Rowboat" by TooManyDemons (CC BY 4.0): python -I tools/ways/boat.py boat.glb art/ways
import sys, json, struct, io
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); B = b[28 + n:]
def acc(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; T = {5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or np.dtype(T).itemsize * k
    return np.stack([np.frombuffer(B, T, k, o + s * q) for q in range(a['count'])])
P, N, U, I = [], [], [], []; at = 0
for m in J['meshes']:
    for q in m['primitives']:
        p, t = acc(q['attributes']['POSITION']), acc(q['attributes']['NORMAL']); P.append(p); N.append(t); U.append(acc(q['attributes']['TEXCOORD_0'])); I.append(acc(q['indices']).ravel() + at); at += len(p)
turn = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)  # the model stands on its z axis
P, N, U, I = turn(np.concatenate(P)), turn(np.concatenate(N)), np.concatenate(U), np.concatenate(I); lo, hi = P.min(0), P.max(0); print(len(P), 'points', len(I) // 3, 'faces', lo, hi, 'uv', U.min(), U.max())
pad = lambda x: x + b'\0' * (-len(x) % 4)
open(f'{out}/boat.bin', 'wb').write(struct.pack('<2I', len(P), len(I)) + struct.pack('<6f', *lo, *hi) + pad(np.round((P - lo) / (hi - lo) * 65535).astype('<u2').tobytes()) + pad(np.round(np.clip(U, 0, 1) * 65535).astype('<u2').tobytes()) + pad(I.astype('<u2').tobytes()) + pad(np.round(N / np.linalg.norm(N, axis=1, keepdims=True) * 127).astype('i1').tobytes()))
M = J['materials'][0]; tex = lambda i: (lambda v: Image.open(io.BytesIO(B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']])).convert('RGB'))(J['bufferViews'][J['images'][J['textures'][i]['source']]['bufferView']])
for name, i, q in (('', M['pbrMetallicRoughness']['baseColorTexture']['index'], 86), ('-relief', M['normalTexture']['index'], 90)):
    a = tex(i); a.save(f'{out}/boat{name}.webp', quality=q, method=6); a.resize((512, 512), Image.LANCZOS).save(f'{out}/boat{name}-s.webp', quality=q, method=6)
