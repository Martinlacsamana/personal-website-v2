"""Small mesh, atlas and GLB toolkit. Coordinates are glTF: +Y up, +Z forward."""
import io, json, struct
import numpy as np
from PIL import Image
from scipy import ndimage

TAU = 2 * np.pi
CENTER, HALF = np.array([0, 0.5, 0]), 0.55
LOD = 1.0  # segment multiplier for the light variant
NORMAL_GAIN = 2.5  # slopes are stored exaggerated for precision; undone by normalTexture.scale


def norm(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def col(c):
    return np.array(c, np.float32)


def hash2(i, j, seed=0.0):
    x = np.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453
    return x - np.floor(x)


# ---------------------------------------------------------------- mesh

class Mesh:
    def __init__(self, atlas):
        self.atlas = atlas
        self.P, self.N, self.UV, self.I = [], [], [], []
        self.n = 0

    def add(self, P, N, UV, I):
        P = np.asarray(P, float).reshape(-1, 3)
        N = norm(np.asarray(N, float).reshape(-1, 3))
        UV = np.asarray(UV, float).reshape(-1, 2)
        I = np.asarray(I, int).reshape(-1, 3)
        # Drop degenerate triangles and orient winding to match normals.
        a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]
        fn = np.cross(b - a, c - a)
        keep = np.linalg.norm(fn, axis=1) > 1e-13
        I, fn = I[keep], fn[keep]
        flip = (fn * N[I].sum(1)).sum(1) < 0
        I = I.copy()
        I[flip] = I[flip][:, ::-1]
        self.P.append(P); self.N.append(N); self.UV.append(UV); self.I.append(I + self.n)
        self.n += len(P)

    def grid(self, P, UV, N=None, wrap=False, outward=None, flip=False):
        """Quad grid. P[i, j]; rows i, cols j. `wrap` shares normals across the j seam."""
        P = np.asarray(P, float)
        r, c = P.shape[:2]
        if N is None:
            di = np.gradient(P, axis=0)
            if wrap:
                core = P[:, :-1]
                dj = np.roll(core, -1, 1) - np.roll(core, 1, 1)
                dj = np.concatenate([dj, dj[:, :1]], 1)
            else:
                dj = np.gradient(P, axis=1)
            N = norm(np.cross(dj, di))
            # Fill degenerate normals from neighbours.
            bad = np.linalg.norm(N, axis=-1) < 0.5
            if bad.any():
                for i in range(r):
                    if bad[i].all():
                        k = min((q for q in range(r) if not bad[q].all()), key=lambda q: abs(q - i))
                        N[i] = norm(N[k].mean(0))
            if flip:
                N = -N
            if outward is not None:
                ref = P - np.asarray(outward, float)
                if (N * ref).sum() < 0:
                    N = -N
        idx = np.arange(r * c).reshape(r, c)
        q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
        I = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        self.add(P, N, UV, I)

    def poly(self, P, UV, n=None, outward=None):
        P = np.asarray(P, float)
        if n is None:
            n = np.zeros(3)
            for k in range(len(P)):
                a, b = P[k], P[(k + 1) % len(P)]
                n += np.cross(a, b)
            n = norm(n)
            if outward is not None and np.dot(n, P.mean(0) - outward) < 0:
                n = -n
        UV = np.broadcast_to(np.asarray(UV, float), (len(P), 2))
        I = [[0, k, k + 1] for k in range(1, len(P) - 1)]
        self.add(P, np.tile(n, (len(P), 1)), UV, I)

    def arrays(self):
        P = np.concatenate(self.P); N = np.concatenate(self.N)
        UV = np.concatenate(self.UV) / np.array([self.atlas.w, self.atlas.h])
        I = np.concatenate(self.I)
        # Weld identical vertices.
        key = np.round(np.concatenate([P * 2e5, N * 127, UV * 65535], 1)).astype(np.int64)[I.reshape(-1)]
        _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        src = I.reshape(-1)[first]
        return P[src], N[src], UV[src], inv.reshape(-1, 3)


def frame(axis, ref=(0, 0, 1)):
    a = norm(axis)
    ref = np.asarray(ref, float)
    if abs(np.dot(a, ref)) > 0.95:
        ref = np.array([1.0, 0, 0])
    u = norm(np.cross(a, ref))
    v = np.cross(a, u)
    return u, a, v


def lathe(m, prof, seg, region, c=(0, 0, 0), axis=(0, 1, 0), hard=40, phase=0.0, ref=(0, 0, 1), scale=(1, 1), arc=TAU):
    """Revolve [(r, h)] listed so the outside is on the right (bottom to top for outer walls).
    Texture v follows profile length; u follows angle."""
    seg = max(4, int(round(seg * LOD)))
    prof = np.asarray(prof, float)
    u, a, v = frame(axis, ref)
    if tuple(axis) == (0, 1, 0):
        u, v = np.array([0, 0, 1.0]), np.array([1.0, 0, 0])  # angle measured from +Z toward +X
    c = np.asarray(c, float)
    d = np.diff(prof, axis=0)
    L = np.linalg.norm(d, axis=1)
    sn = np.stack([d[:, 1], -d[:, 0]], 1) / L[:, None]
    s = np.concatenate([[0], np.cumsum(L)]) / L.sum()
    th = phase + np.linspace(0, arc, seg + 1)
    radial = (np.cos(th)[:, None] * u * scale[0] + np.sin(th)[:, None] * v * scale[1])
    rn = norm(np.cos(th)[:, None] * u / scale[0] + np.sin(th)[:, None] * v / scale[1])
    # Split into smooth runs.
    runs, start = [], 0
    for k in range(1, len(d)):
        if np.dot(sn[k - 1], sn[k]) < np.cos(np.radians(hard)):
            runs.append((start, k)); start = k
    runs.append((start, len(d)))
    for i0, i1 in runs:
        ks = np.arange(i0, i1 + 1)
        vn = []
        for k in ks:
            acc = np.zeros(2)
            if k > i0: acc += sn[k - 1]
            if k < i1: acc += sn[k]
            vn.append(acc / np.linalg.norm(acc))
        vn = np.array(vn)
        P = c + prof[ks, 0][:, None, None] * radial[None] + prof[ks, 1][:, None, None] * a
        N = vn[:, 0][:, None, None] * rn[None] + vn[:, 1][:, None, None] * a
        uu, vv = np.meshgrid(np.linspace(0, 1, seg + 1), s[ks])
        m.grid(P, region.uv(uu, vv), N=N)


def tube(m, path, radius, seg, region, caps=False, ref=(0, 0, 1), aspect=1.0):
    seg = max(4, int(round(seg * LOD)))
    path = np.asarray(path, float)
    radius = np.broadcast_to(np.asarray(radius, float), (len(path),))
    t = norm(np.gradient(path, axis=0))
    th = np.linspace(0, TAU, seg + 1)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    P, N = [], []
    u = norm(np.cross(t[0], ref)) if abs(np.dot(t[0], ref)) < 0.95 else norm(np.cross(t[0], [1, 0, 0]))
    for k in range(len(path)):
        u = norm(u - t[k] * np.dot(u, t[k]))
        v = np.cross(t[k], u)
        rad = np.cos(th)[:, None] * u + np.sin(th)[:, None] * v * aspect
        P.append(path[k] + rad * radius[k])
        N.append(norm(np.cos(th)[:, None] * u * aspect + np.sin(th)[:, None] * v))
    P, N = np.array(P), np.array(N)
    uu, vv = np.meshgrid(np.linspace(0, 1, seg + 1), L / L[-1])
    m.grid(P, region.uv(uu, vv), N=N)
    if caps:
        for k, sgn in ((0, -1), (-1, 1)):
            m.poly(P[k, :-1], region.uv(0.5, 0.5), n=t[k] * sgn)


def box(m, c, size, region, axes=np.eye(3), bevel=0.0):
    """Box with optional chamfered edges. axes rows are the local x, y, z directions."""
    c = np.asarray(c, float); h = np.asarray(size, float) / 2; A = np.asarray(axes, float)
    W = lambda p: c + np.asarray(p) @ A
    b = min(bevel, h.min() * 0.6) if LOD == 1 else 0
    uvc = region.uv(np.array([0.1, 0.9, 0.9, 0.1]), np.array([0.1, 0.1, 0.9, 0.9]))
    for ax in range(3):
        o1, o2 = (ax + 1) % 3, (ax + 2) % 3
        for sg in (-1, 1):
            pts = []
            for s1, s2 in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                p = np.zeros(3); p[ax] = sg * h[ax]; p[o1] = s1 * (h[o1] - b); p[o2] = s2 * (h[o2] - b)
                pts.append(p)
            m.poly(W(pts), uvc, n=A[ax] * sg)
    if b > 0:
        for ax in range(3):
            o1, o2 = (ax + 1) % 3, (ax + 2) % 3
            for s1 in (-1, 1):
                for s2 in (-1, 1):
                    pts = []
                    for e, f in ((-1, 0), (1, 0), (1, 1), (-1, 1)):
                        p = np.zeros(3); p[ax] = e * (h[ax] - b)
                        p[o1] = s1 * (h[o1] - (b if f else 0)); p[o2] = s2 * (h[o2] - (0 if f else b))
                        pts.append(p)
                    m.poly(W(pts), uvc, outward=c)
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1):
                    sg = np.array([sx, sy, sz])
                    pts = [sg * (h - b * (1 - np.eye(3)[k])) for k in range(3)]
                    m.poly(W(pts), region.uv(0.5, 0.5), outward=c)


def inset(poly, d):
    """Offset a convex-ish 2D polygon inward by d (scalar or per-vertex)."""
    p = np.asarray(poly, float)
    area = 0.5 * np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1])
    sg = 1 if area > 0 else -1
    e = norm(np.roll(p, -1, 0) - p)
    n = np.stack([-e[:, 1], e[:, 0]], 1) * sg
    n0 = np.roll(n, 1, 0)
    bis = norm(n + n0)
    k = 1 / np.maximum((bis * n).sum(1), 0.35)
    return p + bis * (k * np.asarray(d))[:, None]


def round_corners(poly, r, steps=3):
    steps = steps if LOD == 1 else 2
    p = np.asarray(poly, float); out = []
    r = np.broadcast_to(r, (len(p),))
    for i in range(len(p)):
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]
        if r[i] <= 0:
            out.append(b); continue
        la, lc = np.linalg.norm(a - b), np.linalg.norm(c - b)
        p0 = b + (a - b) / la * min(r[i], la * 0.45); p1 = b + (c - b) / lc * min(r[i], lc * 0.45)
        for t in np.linspace(0, 1, steps + 1):
            out.append((1 - t) ** 2 * p0 + 2 * t * (1 - t) * b + t * t * p1)
    return np.array(out)


# ---------------------------------------------------------------- textures

class Atlas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.alb = np.full((h, w, 3), 0.5, np.float32)
        self.rough = np.full((h, w), 0.4, np.float32)
        self.metal = np.ones((h, w), np.float32)
        self.ao = np.ones((h, w), np.float32)
        self.nrm = np.zeros((h, w, 3), np.float32); self.nrm[..., 2] = 1
        self.pad = 6
        self.free = [(0, 0, w, h)]

    def alloc(self, w, h):
        w, h = int(round(w)), int(round(h))
        W, H = w + 2 * self.pad, h + 2 * self.pad
        fits = [f for f in self.free if f[2] >= W and f[3] >= H]
        assert fits, ('atlas full', w, h)
        f = min(fits, key=lambda f: min(f[2] - W, f[3] - H))
        self.free.remove(f)
        fx, fy, fw, fh = f
        if fw - W > fh - H:
            self.free += [(fx + W, fy, fw - W, fh), (fx, fy + H, W, fh - H)]
        else:
            self.free += [(fx + W, fy, fw - W, H), (fx, fy + H, fw, fh - H)]
        x, y = fx + self.pad, fy + self.pad
        assert x + w + self.pad <= self.w and y + h + self.pad <= self.h, (x, y, w, h)
        return Region(self, x, y, w, h)

    def images(self):
        a = np.clip(self.alb, 0, 1)
        srgb = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
        orm = np.stack([self.ao, self.rough, self.metal], -1)
        nrm = norm(self.nrm * [NORMAL_GAIN, NORMAL_GAIN, 1]) * 0.5 + 0.5
        f = lambda x: Image.fromarray((np.clip(x, 0, 1) * 255 + 0.5).astype(np.uint8))
        return f(srgb), f(orm), f(nrm)


class Region:
    def __init__(self, at, x, y, w, h):
        self.at, self.x, self.y, self.w, self.h = at, x, y, w, h
        u = (np.arange(w, dtype=np.float32) + 0.5) / w
        v = 1 - (np.arange(h, dtype=np.float32) + 0.5) / h
        self.u, self.v = np.meshgrid(u, v)
        z = lambda: np.zeros((h, w), np.float32)
        self.alb = np.full((h, w, 3), 0.6, np.float32)
        self.rough = z() + 0.25; self.metal = z() + 1; self.ao = z() + 1
        self.hgt = z()          # height in texels
        self.tilt = np.zeros((h, w, 2), np.float32)  # extra slope (x right, y up)
        self.rng = np.random.default_rng(x * 7919 + y * 104729 + w)

    def uv(self, u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), np.asarray(v, float))
        return np.stack([self.x + u * self.w, self.y + (1 - v) * self.h], -1)

    def noise(self, sx, sy=None, wrap=False):
        """Smooth noise, feature size in texels, roughly unit variance."""
        sy = sx if sy is None else sy
        gw, gh = max(2, int(round(self.w / sx))), max(2, int(round(self.h / sy)))
        g = self.rng.standard_normal((gh, gw)).astype(np.float32)
        mode = ('reflect', 'grid-wrap') if wrap else 'reflect'
        if wrap:
            g2 = np.concatenate([g[:, -2:], g, g[:, :2]], 1)
            g2 = np.pad(g2, ((2, 2), (0, 0)), mode='edge')
            yy = (np.arange(self.h) + 0.5) / self.h * gh + 1.5
            xx = (np.arange(self.w) + 0.5) / self.w * gw + 1.5
            out = ndimage.map_coordinates(g2, np.meshgrid(yy, xx, indexing='ij'), order=3, mode='nearest')
        else:
            out = ndimage.zoom(g, (self.h / gh, self.w / gw), order=3, mode='reflect')[:self.h, :self.w]
            if out.shape != (self.h, self.w):
                out = np.pad(out, ((0, self.h - out.shape[0]), (0, self.w - out.shape[1])), mode='edge')
        return (out / (out.std() + 1e-6)).astype(np.float32)

    def fbm(self, s, octaves=4, wrap=False, aspect=1.0):
        out = 0; amp = 1; tot = 0
        for _ in range(octaves):
            out = out + amp * self.noise(max(1.5, s), max(1.5, s * aspect), wrap)
            tot += amp; amp *= 0.5; s /= 2
        return out / tot * 1.6

    def layer(self, mask, alb=None, rough=None, metal=None, ao=None, hgt=None):
        mask = np.asarray(mask, np.float32)
        if alb is not None: self.alb = mix(self.alb, np.asarray(alb, np.float32), mask[..., None])
        if rough is not None: self.rough = mix(self.rough, rough, mask)
        if metal is not None: self.metal = mix(self.metal, metal, mask)
        if ao is not None: self.ao = self.ao * mix(1, ao, mask)
        if hgt is not None: self.hgt = self.hgt + hgt * mask

    def commit(self, strength=1.0, wrap=False):
        h = self.hgt.astype(np.float32)
        mode = 'wrap' if wrap else 'nearest'
        dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5 if wrap else np.gradient(h, axis=1)
        dy = -np.gradient(h, axis=0)
        n = np.stack([-dx * strength + self.tilt[..., 0], -dy * strength + self.tilt[..., 1], np.ones_like(h)], -1)
        p = self.at.pad
        sl = np.s_[self.y - p:self.y + self.h + p, self.x - p:self.x + self.w + p]
        for dst, src in ((self.at.alb, self.alb), (self.at.rough, np.clip(self.rough, 0.04, 1)),
                         (self.at.metal, np.clip(self.metal, 0, 1)), (self.at.ao, np.clip(self.ao, 0, 1)),
                         (self.at.nrm, norm(n))):
            src = np.broadcast_to(src, (self.h, self.w) + dst.shape[2:])
            ex = ((0, 0),) * (dst.ndim - 2)
            src = np.pad(src, ((0, 0), (p, p)) + ex, mode='wrap' if wrap else 'edge')
            dst[sl] = np.pad(src, ((p, p), (0, 0)) + ex, mode='edge')
        return self


def hexgrid(x, y, size):
    """Pointy-top hexes `size` wide. Returns edge distance (0..0.5), cell id, offset from centre, centre."""
    px, py = x / size, y / size
    sy = 1.7320508
    ax, ay = np.floor(px) + 0.5, (np.floor(py / sy) + 0.5) * sy
    bx, by = (np.floor(px - 0.5) + 1.0), (np.floor(py / sy - 0.5) + 1.0) * sy
    dax, day, dbx, dby = px - ax, py - ay, px - bx, py - by
    pick = dax ** 2 + day ** 2 < dbx ** 2 + dby ** 2
    ox, oy = np.where(pick, dax, dbx), np.where(pick, day, dby)
    cx, cy = np.where(pick, ax, bx), np.where(pick, ay, by)
    qx, qy = np.abs(ox), np.abs(oy)
    edge = 0.5 - np.maximum(qx, qx * 0.5 + qy * 0.8660254)
    return edge, np.round(cx * 2), np.round(cy / (sy / 2)), ox, oy, cx * size, cy * size


def rrect(x, y, cx, cy, hw, hh, r=0.0):
    """Signed distance to a rounded rectangle (negative inside)."""
    qx, qy = np.abs(x - cx) - hw + r, np.abs(y - cy) - hh + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


# ---------------------------------------------------------------- GLB

def encode(img, fmt, q):
    b = io.BytesIO()
    if fmt == 'webp':
        img.save(b, 'WEBP', quality=q, method=6)
    else:
        img.save(b, 'JPEG', quality=q, subsampling=0, optimize=True)
    return b.getvalue()


def write_glb(path, parts, fmt='webp'):
    """parts: list of dict(name, P, N, UV, I, images=(alb, orm, nrm), quality, extras)."""
    g = {'asset': {'version': '2.0', 'generator': 'ship build script'}, 'scene': 0,
         'scenes': [{'name': 'stack', 'nodes': []}], 'nodes': [], 'meshes': [], 'materials': [],
         'accessors': [], 'bufferViews': [], 'buffers': [], 'images': [], 'textures': [],
         'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}]}
    g['extensionsUsed'] = g['extensionsRequired'] = ['KHR_mesh_quantization'] + (['EXT_texture_webp'] if fmt == 'webp' else [])
    blob = bytearray()

    def view(data, target=None, stride=None):
        while len(blob) % 4: blob.append(0)
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
        if target: v['target'] = target
        if stride: v['byteStride'] = stride
        blob.extend(data); g['bufferViews'].append(v)
        return len(g['bufferViews']) - 1

    def acc(arr, ctype, typ, target, stride=None, **kw):
        a = {'bufferView': view(arr.tobytes(), target, stride), 'componentType': ctype, 'count': len(arr), 'type': typ, **kw}
        g['accessors'].append(a); return len(g['accessors']) - 1

    def tex(img, name, q):
        g['images'].append({'name': name, 'bufferView': view(encode(img, fmt, q)), 'mimeType': 'image/' + fmt})
        i = len(g['images']) - 1
        t = {'sampler': 0, 'name': name}
        if fmt == 'webp': t['extensions'] = {'EXT_texture_webp': {'source': i}}
        else: t['source'] = i
        g['textures'].append(t); return len(g['textures']) - 1

    for k, p in enumerate(parts):
        n = p['name']
        # Positions as normalized int16 in a fixed cube shared by both stages.
        P = np.zeros((len(p['P']), 4), '<i2')
        P[:, :3] = np.round((p['P'] - CENTER) / HALF * 32767)
        N = np.zeros((len(P), 4), 'i1')
        N[:, :3] = np.round(p['N'] * 127)
        UV = np.round(np.clip(p['UV'], 0, 1) * 65535).astype('<u2')
        assert len(P) < 65536
        I = p['I'].astype('<u2').reshape(-1)
        attrs = {'POSITION': acc(P, 5122, 'VEC3', 34962, 8, normalized=True, min=P[:, :3].min(0).tolist(), max=P[:, :3].max(0).tolist()),
                 'NORMAL': acc(N, 5120, 'VEC3', 34962, 4, normalized=True),
                 'TEXCOORD_0': acc(UV, 5123, 'VEC2', 34962, normalized=True)}
        ind = acc(I, 5123, 'SCALAR', 34963)
        qa, qo, qn = p['quality']
        ta, to, tn = tex(p['images'][0], n + '_basecolor', qa), tex(p['images'][1], n + '_orm', qo), tex(p['images'][2], n + '_normal', qn)
        g['materials'].append({'name': n, 'pbrMetallicRoughness': {'baseColorTexture': {'index': ta},
                               'metallicRoughnessTexture': {'index': to}},
                               'occlusionTexture': {'index': to}, 'normalTexture': {'index': tn, 'scale': 1 / NORMAL_GAIN}})
        g['meshes'].append({'name': n, 'primitives': [{'attributes': attrs, 'indices': ind, 'material': k, 'mode': 4}]})
        g['nodes'].append({'name': n, 'mesh': k, 'translation': CENTER.tolist(), 'scale': [HALF] * 3, 'extras': p.get('extras', {})})
        g['scenes'][0]['nodes'].append(k)
    while len(blob) % 4: blob.append(0)
    g['buffers'].append({'byteLength': len(blob)})
    js = json.dumps(g, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack('<I4s', len(js), b'JSON') + js)
        f.write(struct.pack('<I4s', len(blob), b'BIN\0') + blob)
