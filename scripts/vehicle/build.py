"""Build the full and light vehicle models. Usage: python3 scripts/vehicle/build.py public/scene [--maps]
Needs numpy, scipy and pillow."""
import sys, os
from PIL import Image
import kit
from kit import write_glb
import ship, booster
from parts import R0, SPLIT, at_ang


def r5(p): return [round(float(c), 5) for c in p]


def geometry(name, mod):
    m, at = mod.build()
    P, N, UV, I = m.arrays()
    print(name, len(P), 'verts', len(I), 'tris', P.min(0).round(4), P.max(0).round(4))
    return dict(P=P, N=N, UV=UV, I=I), at


def part(name, mod, quality, extras):
    g, at = geometry(name, mod)
    return dict(g, name=name, mod=mod, images=at.images(), quality=quality, extras=extras)


def scaled(img, k):
    return img if k == 1 else img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)


if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    parts = [
        part('booster', booster, (80, 78, 80), {
            'pivot': [0, 0.29, 0], 'base': 0.0, 'top': SPLIT, 'radius': R0, 'exhaust': [0, booster.EXIT, 0]}),
        part('ship', ship, (80, 75, 75), {
            'pivot': [0, 0.79, 0], 'base': SPLIT, 'nose': 1.0, 'radius': R0, 'heatShield': [0, 0, 1],
            'exhaust': [0, round(ship.EXIT, 4), 0],
            'beacon': r5(at_ang(*ship.BEACON)),
            'thrusters': [r5(at_ang(a, y)) for a, y in ship.PORTS]})]
    for p in parts if '--maps' in sys.argv else []:
        for im, k in zip(p['images'], ('basecolor', 'orm', 'normal')):
            im.save(f"{out}/{p['name']}_{k}.png")
    kit.LOD = 0.5
    light = [dict(p, **geometry(p['name'], p['mod'])[0], images=[scaled(i, 0.5) for i in p['images']], quality=(78, 75, 78)) for p in parts]
    # Roughness and normals hold up at a lower resolution than color.
    full = [dict(p, images=[scaled(i, k) for i, k in zip(p['images'], (1, 0.75, 0.75))]) if p['name'] == 'ship' else p for p in parts]
    for name, ps in (('vehicle.glb', full), ('vehicle-light.glb', light)):
        write_glb(f'{out}/{name}', ps)
        print(name, os.path.getsize(f'{out}/{name}'))
