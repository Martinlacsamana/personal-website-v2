"""Shared vehicle dimensions and reusable sub-assemblies."""
import numpy as np
import kit
from kit import TAU, norm, smooth, mix, col, lathe, tube, box, inset, round_corners, hash2, rrect
from surfaces import steel, tiles, groove, fill, port, swatch, engine_outer, engine_inner, scorch, STEEL

R0, SPLIT, NOSE = 0.038, 0.58, 0.85
CIRC = TAU * R0


def body_r(y):
    t = np.clip((np.asarray(y, float) - NOSE) / (1 - NOSE), 0, 1)
    return R0 * np.maximum(1 - t * t, 0) ** 0.62 * (1 - 0.12 * t)


def at_ang(a, y, r=None):
    """Point on (or off) the hull; angle 0 faces +Z, +pi/2 faces +X."""
    r = body_r(y) if r is None else r
    a, y, r = np.broadcast_arrays(a, y, r)
    return np.stack([r * np.sin(a), y, r * np.cos(a)], -1)


def radial(a):
    return np.array([np.sin(a), 0, np.cos(a)])


def tangent(a):
    return np.array([np.cos(a), 0, -np.sin(a)])


def surf_frame(a, y):
    """Outward normal, tangent and up-slope directions on the hull."""
    e = 1e-4
    dr = (body_r(y + e) - body_r(y - e)) / (2 * e)
    n = norm(radial(a) - np.array([0, dr, 0]))
    t = tangent(a)
    return n, t, np.cross(n, t)


def swatches(at):
    return dict(
        steel=swatch(at, [0.55, 0.55, 0.555], 0.36, 1, var=0.03),
        dull=swatch(at, [0.42, 0.42, 0.43], 0.42, 1, var=0.03),
        dark=swatch(at, [0.20, 0.20, 0.21], 0.45, 1, var=0.03),
        void=swatch(at, [0.01, 0.01, 0.01], 0.8, 0, ao=0.4),
        lens=swatch(at, [0.25, 0.08, 0.06], 0.3, 0),
    )


def bell_profile(r, h, throat=0.3, n=10):
    k = np.linspace(0, 1, n)
    rr = r * (throat + (1 - throat) * (1 - k ** 1.9) ** 0.85)
    return np.stack([rr, k * h], 1)


def engine(m, c, r, h, regs, sw, seg=32, throat=0.28, detail=True, top=0.01):
    """Bell with its exit at c, rising h to the throat, powerhead above."""
    c = np.asarray(c, float)
    wall = r * 0.025
    low = kit.LOD < 1
    prof = bell_profile(r, h, throat, (6 if low else 8) if detail else 3)
    lathe(m, prof, seg, regs['outer'], c, hard=60)
    inner = prof[[0, len(prof) // 2, -1] if detail else [0, -1]].copy()
    inner[:, 0] -= wall
    # Inner wall listed top to bottom faces inward; flip v so 0 is the exit.
    lathe(m, inner[::-1], seg, FlipV(regs['inner']), c, hard=60)
    if not detail:
        return
    lathe(m, [(r - wall, 0), (r, 0)], seg, sw['dull'], c, hard=80)
    lathe(m, [(0, h * 1.02), (r * throat, h)], 8, sw['void'], c)
    if low:
        lathe(m, [(r * throat, h), (r * throat * 1.4, h + top)], 8, sw['dark'], c)
        return
    # Manifold hoop.
    rr = np.interp(0.62 * h, prof[:, 1], prof[:, 0])
    t, y = r * 0.04, 0.62 * h
    lathe(m, [(rr - t * 0.3, y - t), (rr + t, y), (rr - t * 0.8, y + t)], seg, sw['dull'], c, hard=120)
    tr = r * throat
    # Powerhead.
    lathe(m, [(tr, h), (tr * 1.3, h + tr * 0.4), (tr * 1.6, h + top * 0.4),
              (tr * 1.6, h + top * 0.7), (tr * 0.7, h + top)], 12, sw['dark'], c)
    for q in range(3 if r > 0.01 else 0):
        a = q * TAU / 3 + 0.4
        d = radial(a)
        p0 = c + d * tr * 1.9 + [0, h + tr * 1.6, 0]
        lathe(m, [(0, -tr * 0.9), (tr * 0.45, -tr * 0.7), (tr * 0.5, tr * 0.6), (0, tr * 0.9)], 8, sw['dull'], p0)
        # Feed line down the bell.
        ks = np.linspace(0.62, 1.0, 4)
        pts = [c + d * (np.interp(k * h, prof[:, 1], prof[:, 0]) + r * 0.07) + [0, k * h, 0] for k in ks]
        pts += [p0]
        tube(m, pts, r * 0.045, 5, sw['steel'] if q else sw['dull'])


class FlipV:
    def __init__(self, reg): self.reg = reg
    def uv(self, u, v): return self.reg.uv(u, 1 - np.asarray(v))


def engine_regs(at, w=512, h=256, **kw):
    return dict(outer=engine_outer(at.alloc(w, h), **kw), inner=engine_inner(at.alloc(w // 2, h // 2), tubes=w // 8))


def slab(m, outline, to3d, thick, front, back, edge, bevel, bounds, crown=0.0, lip=0.45):
    """Bevelled plate. outline in (u, v); to3d(u, v, w) -> xyz; thick(u, v) -> full thickness."""
    o = np.asarray(outline, float)
    i1 = inset(o, bevel)
    i2 = inset(o, bevel * 0.3)
    u0, v0, u1, v1 = bounds
    fu = lambda p: (p[:, 0] - u0) / (u1 - u0)
    fv = lambda p: (p[:, 1] - v0) / (v1 - v0)
    cen2 = o.mean(0)
    cen = to3d(cen2[0], cen2[1], 0.0)
    T = lambda p: thick(p[:, 0], p[:, 1]) / 2
    ring = lambda p, w: to3d(p[:, 0], p[:, 1], w)
    close = lambda a: np.concatenate([a, a[:1]])
    per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(close(o), axis=0), axis=1))])
    per /= per[-1]
    for sg, reg in ((1, front), (-1, back)):
        F = ring(i1, sg * T(i1))
        M = ring(i2, sg * T(i2) * (lip + (1 - lip) * 0.72))
        E = ring(o, sg * T(o) * lip)
        # Face: concentric rings so the crown and taper read smoothly.
        fs = (0, 0.35, 0.7, 1.0) if kit.LOD == 1 else (0, 0.5, 1.0)
        rings = [i1 + (cen2 - i1) * f for f in fs]
        P = np.array([close(ring(q, sg * (T(q) + crown * np.sin(f * np.pi / 2)))) for q, f in zip(rings, fs)])
        UV = np.array([reg.uv(fu(close(q)), fv(close(q))) for q in rings])
        nrm = norm(to3d(cen2[0], cen2[1], sg * 0.01) - cen)
        # Per-vertex normals from the thickness field.
        e = 1e-3
        def fn(q):
            g = lambda du, dv: to3d(q[:, 0] + du, q[:, 1] + dv, sg * thick(q[:, 0] + du, q[:, 1] + dv) / 2)
            n = norm(np.cross(g(e, 0) - g(-e, 0), g(0, e) - g(0, -e)))
            return n * np.sign((n @ nrm))[:, None]
        N = np.array([fn(close(q)) for q in rings])
        if crown:
            # Suggest a gentle camber by splaying the normals outward.
            out2 = norm(close(i1) - cen2)
            for ri, f in enumerate(1 - np.array(fs)):
                q = close(i1)
                dirn = norm(to3d(q[:, 0] + out2[:, 0] * e, q[:, 1] + out2[:, 1] * e, 0 * q[:, 0]) - to3d(q[:, 0], q[:, 1], 0 * q[:, 0]))
                N[ri] = norm(N[ri] + dirn * 0.10 * f)
        m.grid(P, UV, N=N)
        B = np.array([close(E), close(M), close(F)])
        uu, vv = np.meshgrid(per, [0, 0.5, 1])
        m.grid(B, edge.uv(uu, vv), outward=cen)
    E1, E0 = ring(o, T(o) * lip), ring(o, -T(o) * lip)
    uu, vv = np.meshgrid(per, [0, 1])
    m.grid(np.array([close(E0), close(E1)]), edge.uv(uu, vv), outward=cen)


def loft(m, sections, reg, cap=None, wrap=True, outward=None):
    """Skin a list of equal-length closed cross-sections."""
    S = np.asarray(sections, float)
    if wrap:
        S = np.concatenate([S, S[:, :1]], 1)
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(S.mean(1), axis=0), axis=1))])
    uu, vv = np.meshgrid(np.linspace(0, 1, S.shape[1]), L / L[-1])
    cen = S.mean(1, keepdims=True) if outward is None else outward
    m.grid(S, reg.uv(uu, vv), wrap=wrap, outward=cen)
    if cap is not None:
        for k in (0, -1):
            m.poly(S[k, :-1] if wrap else S[k], cap.uv(0.5, 0.5), outward=S.mean((0, 1)))
