"""Painters for steel, tile and engine alloy. Coordinates x, y are in model units."""
import numpy as np
from scipy import ndimage
from kit import smooth, mix, col, hash2, hexgrid, rrect

STEEL = col([0.60, 0.60, 0.605])
STRAW = col([0.58, 0.50, 0.40])
BRONZE = col([0.44, 0.36, 0.30])
BLUED = col([0.36, 0.36, 0.42])
ROUGH = 0.30


def steel(R, x, y, px, ring=0.0152, y0=0.0, seams=None, panels=4, circ=0.2388, wrap=True, rough=ROUGH, seed=1.0, wave=1.0, weld=1.0):
    """Welded stainless barrel. x runs around the hull in [0, circ)."""
    k = px  # texels per unit
    s = lambda n: max(2.0, n * k)
    if seams is None:
        seams = np.arange(y0, y.max() + ring, ring)
    seams = np.asarray(seams)
    idx = np.clip(np.searchsorted(seams, y) - 1, 0, len(seams) - 2)
    lo, hi = seams[idx], seams[idx + 1]
    t = np.clip((y - lo) / (hi - lo), 0, 1)
    dseam = np.minimum(y - lo, hi - y) * k  # texels
    segf = x / circ * panels + hash2(idx, 3.0, seed) * panels
    seg = np.mod(np.floor(segf), panels)
    dvert = (0.5 - np.abs(segf - np.floor(segf) - 0.5)) * circ / panels * k
    pid = hash2(idx, seg, seed)
    pid2 = hash2(idx, seg, seed + 5)
    rid = hash2(idx, 11.0, seed)

    brush = R.noise(s(0.03), 1.6, wrap) * 0.6 + R.noise(s(0.008), 1.5, wrap) * 0.4
    mottle = R.fbm(s(0.02), 4, wrap)
    can = R.noise(s(0.012), s(0.007), wrap)
    can2 = R.noise(s(0.005), s(0.004), wrap)
    streak = R.noise(s(0.0015), s(0.03), wrap)

    R.alb = np.broadcast_to(STEEL, (R.h, R.w, 3)).copy() * (0.96 + 0.06 * rid + 0.02 * pid + 0.012 * mottle)[..., None]
    R.alb *= (1 + (pid2[..., None] - 0.5) * col([0.03, 0.0, -0.03]))
    R.rough = rough + 0.05 * (rid - 0.5) + 0.015 * (pid2 - 0.5) + 0.015 * mottle + 0.01 * brush + 0.008 * streak
    R.metal = np.ones_like(R.rough)

    # Oil canning and per-ring bulge: what makes the reflections ripple.
    R.hgt = np.zeros_like(R.rough)
    R.tilt[..., 0] += can * 0.004 * wave
    bulge = (0.5 - t) * (0.012 + 0.016 * rid) * wave
    R.tilt[..., 1] += bulge * 1.4 + (rid - 0.5) * 0.014 * wave

    # Circumferential weld: bead, groove, heat-affected tint.
    vary = 0.75 + 0.25 * np.clip(R.noise(s(0.01), s(0.01), wrap), -1.5, 1.5)
    w = max(1.0, 0.00026 * k)
    for d, amt in ((dseam, 1.0 * weld), (dvert, 0.25 * weld)):
        haz = np.exp(-(d / (w * 4.0)) ** 2) * vary * amt
        inner = np.exp(-(d / (w * 1.8)) ** 2) * amt
        bead = smooth(w * 1.1, w * 0.2, d) * amt
        R.layer(haz * 0.40, alb=STRAW, rough=rough + 0.04)
        R.layer(inner * 0.45, alb=BRONZE, rough=rough + 0.08)
        R.layer(np.exp(-((d - w * 1.4) / (w * 0.7)) ** 2) * 0.25 * amt, alb=BLUED)
        R.layer(bead * 0.85, alb=col([0.28, 0.27, 0.26]), rough=rough + 0.18, ao=0.85)
        R.hgt = R.hgt - 0.2 * amt * np.exp(-(d / (w * 3)) ** 2) + 0.3 * bead
    return dict(idx=idx, t=t, streak=streak, mottle=mottle, brush=brush)


def tiles(R, x, y, px, size, mask_fn, seed=0.0, gap=0.07):
    """Hex heat-shield tiles. mask_fn(cx, cy) -> bool per tile centre. Returns coverage."""
    k = px
    edge, i, j, ox, oy, cx, cy = hexgrid(x, y, size)
    m = mask_fn(cx, cy).astype(np.float32)
    tp = size * k  # tile width in texels
    h1, h2, h3, h4 = (hash2(i, j, seed + q) for q in (1, 2, 3, 4))
    e = edge * tp  # texels to edge
    gw = max(0.35, gap * tp * 0.5)
    face = smooth(gw - 0.5, gw + 0.7, e)
    grain = R.noise(6.0)
    broad = getattr(R, 'broad', None)
    if broad is None: broad = R.fbm(max(8, 0.03 * k), 3)
    tone = 0.034 + 0.012 * h1 + 0.004 * broad
    tone = np.where(h4 > 0.98, tone * 1.35, tone)  # replacement tiles
    tone = np.where(h4 < 0.04, tone * 0.75, tone)
    alb = tone[..., None] * col([1.0, 0.98, 0.96]) * (1 + 0.06 * grain)[..., None]
    alb = mix(col([0.016, 0.016, 0.016]), alb, face[..., None])
    rough = mix(0.8, 0.55 + 0.14 * h2 + 0.04 * broad, face)
    R.layer(m, alb=alb, rough=rough, metal=0.0, ao=mix(0.7, 1.0, face))
    bev = smooth(gw * 0.5, gw + max(1.2, tp * 0.12), e)
    th = bev * 0.4
    R.hgt = mix(R.hgt, th + 0.8, m)
    tx = (h3 - 0.5) * 0.07
    ty = (hash2(i, j, seed + 9) - 0.5) * 0.07
    R.tilt[..., 0] = mix(R.tilt[..., 0], tx * face, m)
    R.tilt[..., 1] = mix(R.tilt[..., 1], ty * face, m)
    return m


def scorch(R, amount, streak):
    """Restrained heat tint and soot on steel."""
    a = np.clip(amount, 0, 1)
    R.layer(smooth(0.0, 0.6, a) * 0.5, alb=STRAW * 0.95)
    R.layer(smooth(0.35, 1.0, a) * 0.55, alb=col([0.36, 0.27, 0.22]))
    R.layer(smooth(0.7, 1.0, a) * 0.5, alb=col([0.16, 0.14, 0.13]), metal=0.8)
    R.rough = R.rough + 0.08 * a


def groove(R, d, px, width=0.00035, depth=1.2, dark=0.25):
    """A cut seam along d=0 (d in model units)."""
    w = max(width, 0.8 / px)
    g = smooth(w + 0.7 / px, w * 0.4, np.abs(d))
    R.layer(g, alb=R.alb * dark, rough=0.5, ao=0.75, hgt=-depth)
    return g


def fill(d, px):
    return smooth(0.7 / px, -0.7 / px, d)


def port(R, x, y, cx, cy, r, px, rim=True):
    d = np.hypot(x - cx, y - cy)
    if rim:
        R.layer(fill(d - r * 1.4, px), alb=col([0.40, 0.40, 0.40]), rough=0.4, metal=1, hgt=0.3)
    R.layer(fill(d - r, px), alb=col([0.03, 0.03, 0.03]), rough=0.7, metal=0, ao=0.5, hgt=-1.0)


def swatch(at, alb, rough, metal, size=32, var=0.08, ao=1.0):
    R = at.alloc(size, size)
    n = R.noise(6)
    R.alb = np.broadcast_to(col(alb), (size, size, 3)) * (1 + var * n)[..., None]
    R.rough = rough + 0.04 * n
    R.metal = np.full_like(R.rough, metal)
    R.ao = np.full_like(R.rough, ao)
    R.hgt = n * 0.15
    return R.commit()


def engine_outer(R, bands=6, tubes=96, tint=1.0, ao_top=0.35):
    """Outside of a nozzle: v=0 at the exit, v=1 at the throat."""
    v, u = R.v, R.u
    n = R.fbm(24, 3, wrap=True)
    st = R.noise(3, 40, wrap=True)
    cool = col([0.36, 0.35, 0.36]); mid = col([0.40, 0.31, 0.24]); hot = col([0.27, 0.25, 0.33])
    a = mix(cool, mid, (smooth(0.15, 0.6, v + 0.08 * n) * tint)[..., None])
    a = mix(a, hot, (smooth(0.55, 0.9, v + 0.08 * n) * tint)[..., None])
    rib = np.sin(u * tubes * 2 * np.pi)
    R.alb = a * (1 + 0.06 * rib + 0.06 * st + 0.05 * n)[..., None]
    R.rough = 0.40 + 0.05 * n + 0.03 * st - 0.03 * rib
    R.metal = np.ones_like(v)
    R.hgt = rib * 0.35
    # Stiffening hoops.
    f = (v * bands) % 1
    hoop = smooth(0.0, 0.03, f) * smooth(0.10, 0.07, f)
    R.layer(hoop, alb=a * 1.12, rough=0.38, hgt=0.7)
    R.ao = R.ao * (1 - 0.35 * np.exp(-((f - 0.14) / 0.04) ** 2))
    R.ao = R.ao * mix(1.0, ao_top, smooth(0.3, 1.0, v))
    # Soot at the lip.
    R.layer(smooth(0.12, 0.0, v + 0.03 * st) * 0.6, alb=col([0.10, 0.09, 0.09]), rough=0.5)
    return R.commit(wrap=True)


def engine_inner(R, tubes=96):
    """Inside of a nozzle: v=0 at the exit, v=1 at the throat."""
    v, u = R.v, R.u
    n = R.fbm(20, 3, wrap=True)
    st = R.noise(2.0, 60, wrap=True)
    rib = np.sin(u * tubes * 2 * np.pi)
    a = mix(col([0.26, 0.25, 0.25]), col([0.38, 0.30, 0.25]), smooth(0.1, 0.8, v + 0.1 * n)[..., None])
    R.alb = a * (1 + 0.04 * st + 0.03 * rib)[..., None]
    R.rough = 0.45 + 0.04 * st
    R.metal = np.ones_like(v) * 0.9
    R.hgt = rib * 0.12
    R.ao = mix(0.85, 0.25, smooth(0.0, 1.0, v))
    return R.commit(wrap=True)
