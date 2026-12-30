import numpy as np
import kit
from kit import *
from surfaces import *
from parts import *

D = 1800
EXIT = -0.008
TOP = 0.556          # top of the tank barrel; vented interstage above
# Original chines at mesh angles 0.2 and pi+0.2 (from +X); convert to atan2(x, z).
CHINES = [np.pi / 2 - 0.2, np.pi / 2 - 0.2 - np.pi]
CHINES += [CHINES[0] - 0.75, CHINES[1] + 0.75]
RACE = np.pi / 2 - 3.9 + TAU
FINS = [np.pi / 4 + i * np.pi / 2 for i in range(4)]
FIN_Y = 0.535


def wrapx(ang, a):
    return ((ang - a + np.pi) % TAU - np.pi) * R0


def paint_hull(at):
    R = at.alloc(CIRC * D, TOP * D)
    ang = (R.u - 0.5) * TAU
    y = R.v * TOP
    x = ang * R0
    S = steel(R, x + CIRC / 2, y, D, ring=0.0152, y0=0.0, panels=2, circ=CIRC, seed=11)
    # Stringer bands on the skirt, common dome and forward dome.
    st = (ang / TAU * 96) % 1
    rib = smooth(0.3, 0.12, np.abs(st - 0.5))
    for y0, y1 in ((0.0, 0.0456), (0.3192, 0.3344), (0.5168, TOP)):
        band = smooth(y0, y0 + 0.001, y) * smooth(y1, y1 - 0.001, y)
        R.hgt += rib * band * 0.15
        R.layer(band * rib * 0.5, alb=STEEL * 0.85, rough=ROUGH + 0.05, ao=0.92)
    # Soot rising from the engines and scorching under the interstage.
    streak = R.noise(8, 60, True) * 0.6 + R.noise(30, 60, True) * 0.6
    aft = np.exp(-y / 0.03) * (0.75 + 0.2 * streak)
    top = np.exp(-(TOP - y) / 0.012) * (0.7 + 0.2 * streak)
    scorch(R, np.maximum(aft, top), streak)
    occ = np.ones_like(y)
    for a in CHINES:
        d = rrect(wrapx(ang, a), y, 0, 0.135, 0.005, 0.11, 0.004)
        occ *= 1 - 0.5 * np.exp(-np.maximum(d, 0) / 0.004)
    d = rrect(wrapx(ang, RACE), y, 0, 0.29, 0.003, 0.26, 0.002)
    occ *= 1 - 0.5 * np.exp(-np.maximum(d, 0) / 0.003)
    for a in FINS:
        d = rrect(wrapx(ang, a), y, 0, FIN_Y, 0.006, 0.006, 0.003)
        occ *= 1 - 0.55 * np.exp(-np.maximum(d, 0) / 0.005)
    R.ao *= occ
    return R.commit(wrap=True)


def chine_tex(at):
    R = at.alloc(64, 384)
    n = R.fbm(12, 3)
    f = (R.v * 14) % 1
    R.alb = np.broadcast_to(STEEL * 0.9, (R.h, R.w, 3)) * (1 + 0.05 * n)[..., None]
    R.rough = ROUGH + 0.06 + 0.03 * n
    R.layer(smooth(0.05, 0.01, np.minimum(f, 1 - f)) * 0.5, alb=col([0.35, 0.34, 0.33]), hgt=-0.5, ao=0.9)
    scorch(R, np.exp(-R.v * 6) * 0.8 + 0.15, n)
    R.ao *= mix(0.6, 1, smooth(0, 0.2, np.minimum(R.u, 1 - R.u)))
    return R.commit()


def grid_fin(m, sw, a):
    o, t, up = radial(a), tangent(a), np.array([0, 1.0, 0])
    c = o * R0 + up * FIN_Y
    A = [o, up, t]
    # Root housing and shaft.
    box(m, c + o * 0.0015, (0.006, 0.010, 0.011), sw['fin'], A, bevel=0.0015)
    lathe(m, [(0.0028, 0), (0.0028, 0.006)], 10, sw['dark'], c + o * 0.002, axis=o)
    r0, r1, hw, th = 0.005, 0.031, 0.0125, 0.005
    outline = [(r0, -0.006), (r0 + 0.006, -hw), (r1, -hw), (r1, hw), (r0 + 0.006, hw), (r0, 0.006)]
    P = lambda p, h=0: c + o * p[0] + t * p[1] + up * h

    def wall(p, q, wdt, hgt, reg):
        p, q = np.array(p, float), np.array(q, float)
        e = q - p; L = np.linalg.norm(e)
        if L < 1e-4: return
        d3 = norm(P(q) - P(p)); s3 = np.cross(d3, up)
        cc, e1, e2, e3 = P((p + q) / 2), d3 * (L / 2 + wdt * 0.25), up * hgt / 2, s3 * wdt / 2
        uv = reg.uv(0.5, 0.5)
        for n_, o_ in ((e2, e3), (-e2, e3), (e3, e2), (-e3, e2)):
            m.poly([cc + n_ - e1 - o_, cc + n_ + e1 - o_, cc + n_ + e1 + o_, cc + n_ - e1 + o_], uv, n=norm(n_))
    for p, q in zip(outline, outline[1:] + outline[:1]):
        wall(p, q, 0.0010, th, sw['fin'])
    # Diagonal lattice clipped to the frame.
    poly = np.array(outline)

    def clip(p0, d):
        ts = []
        for p, q in zip(poly, np.roll(poly, -1, 0)):
            e = q - p
            den = d[0] * e[1] - d[1] * e[0]
            if abs(den) < 1e-12: continue
            w = p - p0
            tt = (w[0] * e[1] - w[1] * e[0]) / den
            uu = (w[0] * d[1] - w[1] * d[0]) / den
            if 0 <= uu <= 1: ts.append(tt)
        return (p0 + d * min(ts), p0 + d * max(ts)) if len(ts) >= 2 else None
    mid = np.array([(r0 + r1) / 2, 0])
    for sg in (1, -1):
        d = norm([1, sg]); nrm = np.array([-d[1], d[0]])
        step = 0.0052 if kit.LOD == 1 else 0.008
        for k in range(-4, 5):
            seg = clip(mid + nrm * k * step, d)
            if seg: wall(seg[0], seg[1], 0.0006, th * 0.9, sw['fin'])


def build():
    at = Atlas(768, 1024)
    m = Mesh(at)
    hreg = paint_hull(at)
    seg = int(56 * kit.LOD)
    a = np.linspace(-np.pi, np.pi, seg + 1)
    ys = np.array([0, 0.004, 0.15, 0.3, 0.45, TOP])
    A, Y = np.meshgrid(a, ys)
    r = np.where(Y == 0, R0 * 0.985, R0)
    m.grid(at_ang(A, Y, r), hreg.uv((A + np.pi) / TAU, Y / TOP), N=np.stack([np.sin(A), 0 * A, np.cos(A)], -1))
    ct = chine_tex(at)
    sw = swatches(at)
    sw['fin'] = swatch(at, [0.16, 0.155, 0.155], 0.55, 0.7)

    # Chines.
    sec = np.array([(-1, -0.2), (-0.85, 0.45), (-0.4, 0.95), (0, 1.05), (0.4, 0.95), (0.85, 0.45), (1, -0.2)])
    for i, ca in enumerate(CHINES):
        y0, y1, k = (0.025, 0.25, 1.0) if i < 2 else (0.03, 0.17, 0.8)
        f = np.array([0, 0.03, 0.08, 0.14, 0.7, 0.8, 0.9, 1.0])
        s = np.array([0.3, 0.7, 0.95, 1, 1, 0.85, 0.5, 0.02])
        o, t = radial(ca), tangent(ca)
        S = [at_ang(ca, y0 + (y1 - y0) * ff, R0 - 0.0005) + (sec[:, :1] * 0.0065 * t * (0.4 + 0.6 * ss) + sec[:, 1:] * 0.0065 * o * ss) * k for ff, ss in zip(f, s)]
        loft(m, S, ct, wrap=False, cap=sw['dark'], outward=at_ang(ca, y0 + (y1 - y0) * f, R0 - 0.004)[:, None])
    # Raceway.
    o, t = radial(RACE), tangent(RACE)
    rs = np.array([(-1, -0.3), (-1, 0.5), (-0.6, 1), (0.6, 1), (1, 0.5), (1, -0.3)])
    yy = [0.03, 0.04, 0.54, 0.55]
    S = [at_ang(RACE, y) + (rs[:, :1] * 0.003 * t + rs[:, 1:] * 0.003 * o) * k for y, k in zip(yy, (0.2, 1, 1, 0.2))]
    loft(m, S, ct, wrap=False, outward=at_ang(RACE, np.array(yy), R0 - 0.004)[:, None])

    for fa in FINS:
        grid_fin(m, sw, fa)
    interstage(m, at, sw)

    # Aft end: heat shield and 33 engines.
    R = at.alloc(256, 64)
    n = R.fbm(8, 3, True)
    R.alb = np.broadcast_to(col([0.08, 0.075, 0.07]), (R.h, R.w, 3)) * (1 + 0.3 * n)[..., None]
    R.rough = 0.6 + 0.1 * n; R.metal = np.full_like(R.u, 0.5); R.ao = np.full_like(R.u, 0.6)
    R.commit(wrap=True)
    lathe(m, [(0, 0.003), (R0 * 0.97, 0.003), (R0 * 0.97, 0), (R0 * 0.985, 0)], 48, R)
    regs = engine_regs(at, 192, 96, bands=4, tubes=32, ao_top=0.4)
    for ring, cnt, ph in ((0.0318, 20, 0), (0.0175, 10, 0.3), (0.0062, 3, 0.5))[:3 if kit.LOD == 1 else 2]:
        for i in range(cnt):
            aa = i * TAU / cnt + ph
            c = (np.cos(aa) * ring, EXIT + (0.002 if cnt == 20 else 0), np.sin(aa) * ring)
            engine(m, c, 0.0047, 0.012, regs, sw, seg=8 if cnt == 20 else 10, throat=0.4, detail=False)
    return m, at


def interstage(m, at, sw):
    """Vented hot-staging ring with a blast dome recessed below the ship's bells."""
    R = at.alloc(256, 48)
    n = R.fbm(10, 3, True)
    R.alb = np.broadcast_to(col([0.14, 0.135, 0.135]), (R.h, R.w, 3)) * (1 + 0.12 * n)[..., None]
    R.rough = 0.42 + 0.08 * n; R.metal = np.full_like(R.u, 0.9)
    R.layer(smooth(0.05, 0.02, np.abs(((R.u * 24) % 1) - 0.5)), alb=col([0.08, 0.08, 0.08]), hgt=-0.5)
    R.commit(wrap=True)
    y0, y1 = TOP, SPLIT - 0.0004
    ri = R0 - 0.0015
    lathe(m, [(R0, y0), (R0, y0 + 0.006), (ri, y0 + 0.006)], 72, R)
    lathe(m, [(ri, y1 - 0.005), (R0, y1 - 0.005), (R0, y1), (ri, y1), (ri, y1 - 0.005)], 72, R)
    n_ = 36 if kit.LOD == 1 else 20
    for i in range(n_):
        a = i * TAU / n_
        o, t = radial(a), tangent(a)
        box(m, o * (R0 - 0.0011) + [0, (y0 + y1) / 2 + 0.0005, 0], (0.002, y1 - y0 - 0.010, 0.115 / n_), sw['fin'], [o, [0, 1, 0], t])
    # Inner liner and dome.
    lathe(m, [(ri, y0 + 0.006), (0.03, y0 + 0.007), (0.015, y0 + 0.011), (0, y0 + 0.013)], 48, R, hard=60)
