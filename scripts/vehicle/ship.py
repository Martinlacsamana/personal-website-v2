import numpy as np
import kit
from scipy import ndimage
from kit import *
from surfaces import *
from parts import *

D = 3800          # texels per unit on the hull
TILE = CIRC / 84  # ~0.0028
Y0, Y1 = SPLIT, 1.0
BAY = SPLIT + 0.034
EXIT = SPLIT - 0.007

# Flap layout. Hinge sits slightly leeward of the widest point.
AFT_Z = -0.005
AFT = dict(y0=0.590, y1=0.712, span=0.029, cant=0.18)
FWD_A = 1.72      # hinge angle of the forward flaps
FWD = dict(y0=0.878, y1=0.952, span=0.024, cant=0.12)
RACE_A = -3.0
BEACON = (-2.6, 0.80)


def shield_edge(y):
    """Half-angle covered by tiles."""
    y = np.asarray(y, float)
    e = 1.52 + 0.0 * y
    # Tiles run up under the hinge fairings.
    e = e + 0.20 * smooth(0.75, 0.735, y)
    e = e + 0.22 * smooth(0.855, 0.875, y)
    e = e + 1.9 * smooth(0.955, 0.992, y) ** 1.5
    return e


def paint_hull(at):
    W, H = int(CIRC * D), int((Y1 - Y0) * D)
    R = at.alloc(W, H)
    ang = (R.u - 0.5) * TAU
    y = Y0 + R.v * (Y1 - Y0)
    x = ang * R0
    r = body_r(y)
    seams = list(np.arange(Y0, NOSE + 1e-6, 0.015)) + [0.88, 0.92, 1.01]
    S = steel(R, x + CIRC / 2, y, D, seams=seams, panels=2, circ=CIRC, seed=3)

    # Skirt stringers, barely raised.
    sk = smooth(0.6095, 0.6085, y) * smooth(0.581, 0.582, y)
    st = (ang / TAU * 72) % 1
    rib = np.exp(-((st - 0.5) / 0.12) ** 2) * sk
    R.hgt += rib * 0.12
    R.layer(rib * 0.5, alb=STEEL * 0.85, rough=ROUGH + 0.05)

    # Restrained heat tint beside the shield and at the skirt.
    dist = (np.abs(ang) - shield_edge(y)) * r
    flow = R.noise(10, 90, True) * 0.5 + R.noise(40, 200, True) * 0.5
    side = np.exp(-np.maximum(dist, 0) / 0.010) * (0.55 + 0.25 * flow)
    aft = np.exp(-(y - Y0) / 0.012) * (0.75 + 0.3 * S['streak'])
    scorch(R, np.maximum(side * 0.7, aft) * 0.7, S['streak'])

    def wrapx(a):
        return ((ang - a + np.pi) % TAU - np.pi) * R0
    # Payload door seam on the leeward side.
    xs = wrapx(-2.3)
    d = rrect(xs, y, 0, 0.826, 0.018, 0.0035, 0.0015)
    groove(R, d, D, 0.0002, 0.5, 0.5)

    # One access hatch and two small vents.
    groove(R, rrect(wrapx(2.4), y, 0, 0.70, 0.005, 0.007, 0.0015), D, 0.00015, 0.4, 0.6)
    for a, yy in ((-2.1, 0.765), (2.6, 0.755)):
        xx = wrapx(a)
        R.layer(fill(rrect(xx, y, 0, yy, 0.0022, 0.0008, 0.0004), D), alb=col([0.08, 0.08, 0.08]), rough=0.6, metal=0.3, ao=0.7, hgt=-0.6)
        tail = np.exp(-(xx / 0.0025) ** 2) * np.exp(-np.maximum(yy - y, 0) / 0.012) * (y < yy)
        R.rough += 0.05 * tail * np.clip(0.6 + 0.4 * S['streak'], 0, 1)

    # Cable raceway along the spine.
    xr = wrapx(RACE_A)
    d = rrect(xr, y, 0, 0.725, 0.002, 0.13, 0.002)
    race = fill(d, D)
    R.layer(race, alb=STEEL * 0.85, rough=ROUGH + 0.1)
    R.tilt[..., 0] += np.clip(xr / 0.002, -1, 1) * 0.25 * race
    R.ao *= 1 - 0.3 * np.exp(-np.maximum(d, 0) / 0.0012) * (1 - race)

    broad = R.fbm(0.03 * D, 3, True)
    # Tiles. Up the nose the pattern is re-fitted every few rows so tiles keep their size.
    rowh = TILE * 0.8660254
    edges_ = [Y0 - 0.01]
    yy = np.floor(0.875 / rowh) * rowh
    while yy < 0.984:
        edges_.append(yy); yy += rowh * (4 if yy < 0.93 else 2)
    edges_ += [yy, 1.01]
    cover = np.zeros_like(y)
    keys = ('alb', 'rough', 'metal', 'ao', 'hgt', 'tilt')
    keep = {k: getattr(R, k).copy() for k in keys}
    for b0, b1 in zip(edges_[:-1], edges_[1:]):
        rows = np.where((y[:, 0] >= b0) & (y[:, 0] < b1))[0]
        if not len(rows): continue
        sl = np.s_[rows[0]:rows[-1] + 1]
        rb = R0 if b0 < NOSE else max(0.006, float(body_r((b0 + min(b1, 1)) / 2)))
        sub = Region.__new__(Region)
        sub.h, sub.w = len(rows), W
        sub.rng = np.random.default_rng(int(b0 * 1e4))
        sub.broad = broad[sl]
        for k, v in keep.items(): setattr(sub, k, v[sl].copy())
        cover[sl] = tiles(sub, ang[sl] * rb, y[sl], D, TILE, lambda cx, cy: np.abs(cx / rb) < shield_edge(cy), seed=b0 * 10)
        for k in keys: getattr(R, k)[sl] = getattr(sub, k)

    # Re-entry streaking on the tiles, very light.
    R.alb *= (1 + cover * 0.10 * np.clip(flow, -1, 1.5))[..., None]

    # Thruster ports.
    for a, yy in PORTS:
        xx = wrapx(a) * float(body_r(yy)) / R0
        for dx in (-0.0011, 0.0011):
            port(R, xx, y, dx, yy, 0.00055, D, rim=False)

    # Contact occlusion around fittings.
    occ = np.ones_like(y)
    for s in (-1, 1):
        # Aft hinge.
        xa = wrapx(s * (np.pi / 2 - np.arcsin(AFT_Z / R0)))
        d = rrect(xa, y, 0, (AFT['y0'] + AFT['y1']) / 2 + 0.004, 0.005, (AFT['y1'] - AFT['y0']) / 2 + 0.008, 0.004)
        occ *= 1 - 0.55 * np.exp(-np.maximum(d, 0) / 0.004)
        xf = wrapx(s * FWD_A)
        d = rrect(xf, y, 0, (FWD['y0'] + FWD['y1']) / 2, 0.004, (FWD['y1'] - FWD['y0']) / 2 + 0.004, 0.003)
        occ *= 1 - 0.55 * np.exp(-np.maximum(d, 0) / 0.004)
    for a, yy, rr in BUMPS:
        d = np.hypot(wrapx(a), y - yy) - rr
        occ *= 1 - 0.5 * np.exp(-np.maximum(d, 0) / 0.002)
    R.ao *= occ
    R.ao *= mix(0.8, 1, smooth(0, 0.004, y - Y0))
    return R.commit(wrap=True)


PORTS = [(-2.35, 0.885), (2.35, 0.885), (-2.3, 0.622), (2.3, 0.622)]
BUMPS = [(BEACON[0], BEACON[1], 0.0012)]


def hull(m, reg):
    ys = [Y0, Y0 + 0.0006, NOSE]
    rows = int(22 * kit.LOD)
    ys += [NOSE + (1 - NOSE) * (1 - (1 - i / rows) ** 1.5) for i in range(1, rows + 1)]
    ys = np.array(ys)
    seg = int(72 * kit.LOD)
    a = np.linspace(-np.pi, np.pi, seg + 1)
    A, Y = np.meshgrid(a, ys)
    r = body_r(Y)
    r[0] -= 0.0005
    P = at_ang(A, Y, r)
    e = 1e-4
    dr = (body_r(np.minimum(Y + e, 1)) - body_r(Y - e)) / (np.minimum(Y + e, 1) - (Y - e))
    N = np.stack([np.sin(A), -dr, np.cos(A)], -1)
    N[-1] = [0, 1, 0]
    m.grid(P, reg.uv((A + np.pi) / TAU, (Y - Y0) / (Y1 - Y0)), N=N)


def flap_textures(at, outline, bounds, dens, ribs):
    u0, v0, u1, v1 = bounds
    w, h = (u1 - u0) * dens, (v1 - v0) * dens
    out = []
    for side in (1, -1):
        R = at.alloc(w, h)
        x, y = u0 + R.u * (u1 - u0), v0 + R.v * (v1 - v0)
        # Distance inside the outline.
        o = np.asarray(outline)
        dist = np.full_like(x, 1.0)
        for p, q in zip(o, np.roll(o, -1, 0)):
            e = q - p
            t = np.clip(((x - p[0]) * e[0] + (y - p[1]) * e[1]) / (e @ e), 0, 1)
            dist = np.minimum(dist, np.hypot(x - p[0] - t * e[0], y - p[1] - t * e[1]))
        if side == 1:
            tiles(R, x, y, dens, TILE, lambda cx, cy: np.ones_like(cx, bool), seed=w)
            # Solid edge strip.
            R.layer(smooth(0.0022, 0.0018, dist) * (x > 0.004), alb=col([0.036, 0.036, 0.037]), rough=0.55, hgt=0.3)
        else:
            pitch = (v1 - v0) / ribs
            S = steel(R, x, y, dens, ring=pitch * 2, y0=v0, panels=1, circ=(u1 - u0) * 3, wrap=False, rough=ROUGH + 0.1, seed=h, wave=0.6, weld=0.6)
            R.alb *= 0.85
            # Soft pressed stiffeners.
            f = ((y - v0) / pitch) % 1
            inner = smooth(0.003, 0.007, dist) * smooth(0.006, 0.010, x)
            rr = np.exp(-(((f - 0.5) * pitch) / 0.0011) ** 2) * inner
            R.layer(rr * 0.3, alb=STEEL * 0.9, rough=ROUGH + 0.1)
            R.hgt += rr * 0.35
            R.ao *= 1 - 0.15 * np.clip(ndimage.gaussian_filter(rr, 3) - rr, 0, 1)
            scorch(R, np.exp(-dist / 0.005) * 0.5 * (x > 0.003) + 0.05 + 0.06 * np.clip(S['mottle'], 0, 2), S['streak'])
            # Tiled border wrapping the edge.
            R.layer(smooth(0.0013, 0.0011, dist) * (x > 0.003), alb=col([0.04, 0.04, 0.042]), rough=0.55, metal=0, hgt=0.3)
        R.ao *= mix(0.45, 1, smooth(0.0, 0.008, x))
        out.append(R.commit())
    return out


def edge_tex(at):
    R = at.alloc(512, 16)
    n = R.noise(8)
    seg = ((R.u * 60) % 1 < 0.08).astype(np.float32)
    R.alb = np.broadcast_to(col([0.04, 0.04, 0.041]), (16, 512, 3)) * (1 + 0.1 * n - 0.5 * seg)[..., None]
    R.rough = 0.55 + 0.04 * n; R.metal = np.zeros_like(R.u); R.hgt = -seg * 0.5
    return R.commit()


def fairing_tex(at, length, girth, dens=3000, split=0.62):
    """u around the section: first half windward (tiles), second half leeward (steel)."""
    R = at.alloc(girth * dens, length * dens)
    x, y = R.u * girth, R.v * length
    tiles(R, x, y, dens, TILE, lambda cx, cy: np.ones_like(cx, bool), seed=5)
    # Clean straight joint between tile and steel.
    lee = smooth(girth * split, girth * split + 1 / dens, x)
    keep = {k: getattr(R, k).copy() for k in ('alb', 'rough', 'metal', 'ao', 'hgt', 'tilt')}
    R.tilt[:] = 0; R.ao[:] = 1
    S = steel(R, x, y, dens, ring=0.024, panels=1, circ=girth * 4, wrap=False, rough=ROUGH + 0.04, seed=length * 100, wave=0.4, weld=0.5)
    scorch(R, 0.2 + 0.1 * S['mottle'], S['streak'])
    for k, v in keep.items():
        l = lee[..., None] if v.ndim == 3 else lee
        setattr(R, k, mix(v, getattr(R, k), l))
    R.ao *= mix(0.55, 1, smooth(0, 0.15, np.minimum(R.u, 1 - R.u)))
    return R.commit()


def flap(m, at, sw, edge, O, U, V, Wd, outline, t0, t1, tex, bounds):
    span = bounds[2]
    def to3d(u, v, w):
        u, v, w = np.broadcast_arrays(u, v, w)
        return O + u[..., None] * U + v[..., None] * V + w[..., None] * Wd
    thick = lambda u, v: mix(t0, t1, np.clip(u / span, 0, 1))
    slab(m, outline, to3d, thick, tex[0], tex[1], edge, bevel=0.0016, bounds=bounds, crown=0.0004)
    return to3d, thick


def build():
    at = Atlas(2048, 1792)
    m = Mesh(at)
    hreg = paint_hull(at)
    hull(m, hreg)

    # ---- flap outlines in (span, along hinge)
    La = AFT['y1'] - AFT['y0']
    aft_o = round_corners([(0.0, 0.0), (AFT['span'], 0.006), (AFT['span'], 0.064), (0.0, La)], [0, 0.005, 0.008, 0], 4)
    aft_b = (0, 0, AFT['span'], La)
    # Forward hinge follows the nose.
    def fwd_frame(s):
        a = s * FWD_A
        p0, p1 = at_ang(a, FWD['y0']), at_ang(a, FWD['y1'])
        V = norm(p1 - p0)
        out = radial(a)
        lee = np.array([0, 0, -1.0])
        U = norm(out - V * (out @ V))
        U = norm(U * np.cos(FWD['cant']) + lee * np.sin(FWD['cant']))
        U = norm(U - V * (U @ V))
        Wd = norm(np.cross(U, V)) * (1 if np.cross(U, V)[2] > 0 else -1)
        return p0 + out * 0.0018, U, V, Wd, np.linalg.norm(p1 - p0)
    Lf = fwd_frame(1)[4]
    fwd_o = round_corners([(0.0, 0.0), (FWD['span'], 0.008), (FWD['span'] * 0.95, 0.032), (0.0, Lf)], [0, 0.004, 0.007, 0], 4)
    fwd_b = (0, 0, FWD['span'], Lf)

    aft_t = flap_textures(at, aft_o, aft_b, 3800, 7)
    fwd_t = flap_textures(at, fwd_o, fwd_b, 3800, 4)
    aft_f = fairing_tex(at, La + 0.035, 0.020)
    fwd_f = fairing_tex(at, Lf + 0.024, 0.015)
    edge = edge_tex(at)
    sw = swatches(at)

    def fairing(path, outs, sides, rad, reg, flat=1.0):
        """Half-round cover along a path; u runs from the windward foot over the top to the leeward foot."""
        th = np.linspace(-0.25, np.pi + 0.25, 13)
        S = []
        for p, o, sd, rr in zip(path, outs, sides, rad):
            S.append(p + rr * (np.cos(th)[:, None] * sd + np.sin(th)[:, None] * o * flat))
        loft(m, S, reg, wrap=False, outward=np.asarray(path)[:, None] - np.asarray(outs)[:, None] * 0.002)

    for s in (1, -1):
        # ---------------- aft flap
        a = s * (np.pi / 2 - np.arcsin(AFT_Z / R0))
        out = np.array([s, 0, 0.0])
        V = np.array([0, 1.0, 0])
        U = norm([s * np.cos(AFT['cant']), 0, -np.sin(AFT['cant'])])
        Wd = norm([s * np.sin(AFT['cant']), 0, np.cos(AFT['cant'])])
        root = at_ang(a, AFT['y0'])
        O = root + out * 0.0015
        to3d, thick = flap(m, at, sw, edge, O, U, V, Wd, aft_o, 0.0068, 0.0024, aft_t, aft_b)
        ys = np.concatenate([np.linspace(0.582, 0.596, 5), np.linspace(0.708, 0.742, 8)])
        rad = 0.0062 * np.sqrt(np.clip((ys - 0.5815) / 0.0145, 0.002, 1)) * np.clip(1 - ((ys - 0.708) / 0.035).clip(0) ** 1.6, 0.03, 1)
        path = [at_ang(a, y) - out * 0.0012 for y in ys]
        fairing(path, [out] * len(ys), [np.array([0, 0, 1.0])] * len(ys), rad, aft_f, flat=0.9)
        hardware(m, sw, to3d, thick, U, V, Wd, [0.022, 0.062], 1.0)

        # ---------------- forward flap
        O, U, V, Wd, _ = fwd_frame(s)
        to3d, thick = flap(m, at, sw, edge, O, U, V, Wd, fwd_o, 0.0055, 0.002, fwd_t, fwd_b)
        ys = np.linspace(FWD['y0'] - 0.012, FWD['y1'] + 0.012, 14)
        k = np.linspace(0, 1, 14)
        rad = 0.0048 * np.minimum(smooth(-0.03, 0.18, k), smooth(1.02, 0.72, k)) * (1 - 0.3 * k) + 0.0003
        path, outs, sides = [], [], []
        for y in ys:
            n, t, _ = surf_frame(s * FWD_A, y)
            path.append(at_ang(s * FWD_A, y) - n * 0.0012); outs.append(n); sides.append(-s * t)
        fairing(path, outs, sides, rad, fwd_f)
        hardware(m, sw, to3d, thick, U, V, Wd, [0.02], 0.75)

    a, y = BEACON
    n, t, up = surf_frame(a, y)
    lathe(m, [(0.0013, -0.0005), (0.0013, 0.0005), (0.0009, 0.0008)], 10, sw['dull'], at_ang(a, y), axis=n)
    lathe(m, [(0.0009, 0.0008), (0.0007, 0.0013), (0, 0.0016)], 10, sw['lens'], at_ang(a, y), axis=n)

    engines(m, at, sw)
    return m, at


def hardware(m, sw, to3d, thick, U, V, Wd, actuators, k):
    """Low actuator covers on the leeward root of a flap."""
    for v in actuators:
        P = lambda u, lift: to3d(u * k, v, -thick(u * k, v) / 2 - lift * k)
        a, b = P(0.002, 0.0006), P(0.011, 0.0002)
        ax = b - a; L = np.linalg.norm(ax)
        rr = 0.0012 * k
        lathe(m, [(rr, 0), (rr, L * 0.6), (rr * 0.6, L * 0.85), (0, L)], 8, sw['dull'], a, axis=ax, hard=70)


def engines(m, at, sw):
    ri = R0 - 0.0012
    # Skirt lip.
    lathe(m, [(ri, SPLIT + 0.0004), (ri + 0.0003, SPLIT), (R0 - 0.0005, SPLIT)], 80, sw['dull'])
    # Inner skirt wall with stringers.
    R = at.alloc(768, 128)
    n = R.fbm(16, 3, True)
    f = (R.u * 72) % 1
    rib = smooth(0.18, 0.1, np.abs(f - 0.5))
    hoop = smooth(0.05, 0.03, np.abs(((R.v * 3) % 1) - 0.5))
    R.alb = np.broadcast_to(col([0.30, 0.28, 0.27]), (R.h, R.w, 3)) * (1 + 0.15 * n)[..., None]
    R.rough = 0.4 + 0.08 * n
    R.layer(np.maximum(rib, hoop), alb=col([0.40, 0.39, 0.38]), hgt=2)
    R.ao = mix(0.9, 0.35, R.v) * (0.8 + 0.2 * rib)
    R.commit(wrap=True)
    lathe(m, [(ri, BAY), (ri, SPLIT + 0.0004)], 64, FlipV(R))
    # Thrust dome.
    R = at.alloc(512, 128)
    n = R.fbm(16, 4, True)
    sp = smooth(0.1, 0.05, np.abs(((R.u * 24) % 1) - 0.5))
    R.alb = np.broadcast_to(col([0.22, 0.21, 0.21]), (R.h, R.w, 3)) * (1 + 0.2 * n)[..., None]
    R.rough = 0.45 + 0.1 * n; R.metal = np.full_like(R.u, 0.8)
    R.layer(sp, alb=col([0.35, 0.34, 0.33]), hgt=2)
    R.ao = np.full_like(R.u, 0.45)
    R.commit(wrap=True)
    lathe(m, [(0, BAY - 0.006), (0.012, BAY - 0.005), (0.026, BAY - 0.002), (ri, BAY)], 48, R, hard=60)

    vac = engine_regs(at, 512, 256, bands=9, tubes=128)
    sl = engine_regs(at, 384, 192, bands=5, tubes=64)
    for i in range(3):
        # Same clocking as the original: angle measured from +X toward +Z.
        a = i * TAU / 3 + 0.5
        c = np.array([np.cos(a) * 0.0215, EXIT, np.sin(a) * 0.0215])
        engine(m, c, 0.0128, 0.028, vac, sw, seg=28, throat=0.22, top=BAY - EXIT - 0.028)
        a2 = a + np.pi / 3
        c2 = np.array([np.cos(a2) * 0.0082, SPLIT + 0.004, np.sin(a2) * 0.0082])
        engine(m, c2, 0.0056, 0.016, sl, sw, seg=16, throat=0.36, top=BAY - SPLIT - 0.020)
        # Plumbing between the big bells.
        a3 = a + np.pi / 3
        d = np.array([np.cos(a3), 0, np.sin(a3)]); t = np.array([-d[2], 0, d[0]])
        for q in ((-1, 0, 1) if kit.LOD == 1 else ()):
            p = d * (ri - 0.003) + t * q * 0.004
            tube(m, [p + [0, BAY, 0], p + [0, SPLIT + 0.016, 0], p - d * 0.004 + [0, SPLIT + 0.012, 0],
                     p - d * 0.012 + [0, SPLIT + 0.013, 0], d * 0.014 + t * q * 0.002 + [0, BAY - 0.004, 0]],
                 0.0011 if q else 0.0016, 6, sw['dull'] if q else sw['steel'])
        lathe(m, [(0, 0), (0.003, 0.001), (0.0035, 0.003), (0.0035, 0.009), (0, 0.011)], 10, sw['dark'], d * 0.026 + t * 0.009 + [0, SPLIT + 0.016, 0])
