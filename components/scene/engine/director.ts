import { PHASES, type ShotName } from "../phases";
import { clamp, easeOut, mix, smooth, track, type Keys, type Vec2, type Vec3, type Vec4 } from "./math";
import { along, exhaust, glow, part, PARTS, SHIP_MID, SPLIT, standing } from "./parts";
import { Mode, type Backdrop, type Frame, type Sprite } from "./renderer";

/** An empty band in the page where the vehicle may fly on narrow screens. Screen units. */
export type Gap = { top: number; bottom: number; at: number; pinned: boolean };

/** Page geometry in screen units (viewport heights, origin at center, y up). */
export type Stage = {
  aspect: number;
  contentRight: number;
  /** Free corridor right of the content. */
  lane: boolean;
  /** Hero copy sits below the launch. */
  stacked: boolean;
  /** Bounds of the hero copy at the top of the page. */
  heroRight: number;
  heroTop: number;
  /** How far the page has scrolled, in viewport heights. */
  scroll: number;
  gaps: Gap[];
  /** 0..1 how much page content covers the screen. */
  covered: number;
};

export type Input = {
  progress: number;
  time: number;
  /** Seconds since the shot began. */
  age: number;
  pointer: Vec2;
  /** 0..1 intent to return home on the lost shot. */
  homeward: number;
  depart: number;
  /** 0..1 arrival of the Earth imagery. */
  earth: number;
};

const FIRE: Vec3 = [1, 0.5, 0.2];
const NO_WINDOW: Vec3 = [5, 6, 0];

const backdrop = (): Backdrop => ({
  horizon: [0, -0.3, 2.5], sun: [0.5, -0.05, 0.6, 0], air: [0, 1, 1, 1], plate: [-1, 2, 1, 0],
  globe: [0, 1, 1, 0.5], shift: [0, 0], exposure: 1, stars: [1, 0.02], fire: [0, 0, 0],
  shade: [0, 0], window: NO_WINDOW, lowShade: [0, 0],
});

const K = {
  // Limb height on wide screens: the camera tilts up with the climb, then the Earth comes back into view.
  limb: [[0, -0.22], [0.06, -0.3], [0.12, -0.4], [0.18, -0.43], [0.3, -0.34], [0.42, -0.36], [0.55, -0.43], [0.86, -0.41], [1, -0.2]],
  radius: [[0.1, 40], [0.18, 12], [0.3, 5], [0.5, 3.6], [0.8, 2.9], [1, 2.5]],
  pitch: [[0, 0], [0.03, 0.01], [0.14, 0.16], [0.3, 0.42], [0.42, 0.62], [0.6, 0.9], [0.8, 1.15], [1, 1.38]],
  height: [[0.14, 0.2], [0.3, 0.24], [0.42, 0.2], [0.55, 0.02], [0.75, 0.12], [0.88, 0.16]],
  drift: [[0.14, -0.05], [0.3, 0.12], [0.42, 0.15], [0.55, 0.05], [0.88, 0.18]],
  size: [[0, 1], [0.14, 0.95], [0.3, 0.85], [0.4, 0.85]],
  reach: [[0.2, 0.9], [0.3, 1.1], [0.5, 0.7], [0.75, 0.5], [0.9, 0.7], [1, 1.2]],
  sunAt: [[0.2, 0.9], [0.3, 0.6], [0.55, 0.9], [0.75, 1.1], [1, 0.6]],
} satisfies Record<string, Keys>;

const PASS: Keys = [[0.2, 0], [0.3, 0.5], [0.4, 0.72], [0.48, 1]];
const NARROW_LIMB: Keys = [[0, -0.22], [0.08, -0.45], [0.14, -0.56], [0.2, -0.56], [0.28, -0.38], [0.46, -0.4], [0.52, -0.56], [0.9, -0.54], [1, -0.24]];

/** Height gained after ignition, in vehicle lengths. Accelerates, then settles into a slow climb. */
export function liftoff(age: number) {
  const t = Math.max(0, age - 0.5);
  const burst = 1.15 * (1 - Math.exp(-Math.pow(t / 2.6, 1.7)));
  return 0.12 + burst + 0.1 * (1 - Math.exp(-t / 40));
}

/** Fits the dusk plate over the viewport with its brightest afterglow near the pad. */
function fitDusk(half: number, ground: number, padX: number, time: number): Vec4 {
  const ratio = 1280 / 481;
  const height = Math.max(0.5 - ground + 0.05, (half * 2) / ratio);
  const width = height * ratio;
  return [clamp(padX + 0.1 - width * 0.68, half - width, -half), width, height, Math.sin(time * 0.03) * 0.006];
}

type Craft = { at: Vec2; pivot: number; len: number; pitch: number; alpha: number; narrow?: boolean };

function craft(out: Sprite[], c: Craft, f: number, thrust: number, time: number, floor: number) {
  const { at, pivot, len, pitch, alpha } = c;
  if (alpha <= 0.002) return;
  const vacuum = smooth(0.12, 0.22, f);
  const staged = f >= PHASES.separation;
  const sep = clamp((f - PHASES.separation) / 0.09);
  const nozzle = along(at, pitch, ((staged ? SPLIT - 0.02 : 0) - pivot) * len);

  // Exhaust behind the hull.
  if (thrust > 0.01) {
    const flick = 1 + Math.sin(time * 37) * 0.03 + Math.sin(time * 23) * 0.03;
    if (vacuum < 1) {
      const l = Math.min(len * 1.5 * flick, Math.max(0.01, (nozzle[1] - floor) * 1.05));
      out.push(glow(along(nozzle, pitch, -l * 0.3), [len * 0.9, l * 1.8], FIRE, 0.35 * thrust * (1 - vacuum), pitch));
      out.push(exhaust("flame", along(nozzle, pitch, len * 0.03), pitch, len * 0.3, l, { mode: Mode.flame, alpha: thrust * (1 - vacuum) }));
    }
    if (vacuum > 0) {
      const bloom = smooth(0.17, 0.28, f) * (1 - smooth(PHASES.separation - 0.03, PHASES.separation, f));
      const size = len * mix(1.2, c.narrow ? 3 : 4.2, bloom);
      out.push(exhaust("plume", nozzle, pitch, size * mix(0.35, 1.25, bloom), size, { alpha: thrust * vacuum * mix(0.5, 0.7, bloom) }));
      out.push(exhaust(undefined, nozzle, pitch, len * 0.22, len * 0.7, { mode: Mode.cone, color: [0.6, 0.7, 1], alpha: 0.5 * thrust * vacuum }));
      out.push(glow(along(nozzle, pitch, -len * 0.03), len * 0.22, [0.8, 0.85, 1], 0.7 * thrust * vacuum));
    }
  }

  if (!staged) {
    out.push(part(PARTS.stackDusk, at, pivot, len, pitch, alpha));
    out.push(part(PARTS.stack, at, pivot, len, pitch, alpha * vacuum));
    return;
  }
  if (sep < 1) {
    // The booster keeps its momentum, drops back, and falls out of frame.
    const base = along(at, pitch, (0.29 - pivot) * len);
    const fall: Vec2 = [base[0] - Math.sin(pitch) * sep * len * 0.5 + sep * len * 0.1, base[1] - Math.cos(pitch) * sep * len * 0.4 - sep * sep * 1.3];
    out.push(part(PARTS.booster, fall, 0.29, len, pitch + sep * 1.4, alpha));
    const joint = along(at, pitch, (SPLIT - pivot) * len);
    const burst = Math.exp(-sep * 9) * smooth(0, 0.02, sep);
    out.push(glow(joint, len * (0.4 + sep * 3), [0.85, 0.9, 1], burst * 0.9 * alpha));
    out.push(glow(joint, len * 0.5, [1, 0.7, 0.4], Math.exp(-sep * 25) * alpha));
  }
  const backlit = smooth(0.88, 0.98, f) * 0.8;
  out.push(part(PARTS.ship, at, pivot, len, pitch, alpha));
  out.push(part(PARTS.shipBacklit, at, pivot, len, pitch, alpha * backlit));
}

function launchSite(back: Sprite[], front: Sprite[], pad: Vec2, size: number, grow: number, thrust: number, nozzle: Vec2, pitch: number, trail: number, time: number, grounded: number, glint: number) {
  const [x, y] = pad;
  const flick = 0.93 + Math.sin(time * 17) * 0.04 + Math.sin(time * 29) * 0.03;
  // Reflection of the flame on the water.
  for (let i = 0; i < 6; i++) {
    const t = i / 6, h = size * 0.28;
    const w = size * (0.35 + t * 1.3);
    back.push({ tex: "glints", at: [x, y - h * (i + 0.5)], size: [w, h], uv: [0, t * 1.5 - time * 0.03, 1, t * 1.5 + 0.25 - time * 0.03], add: true, color: [1, 0.6, 0.3], alpha: thrust * (1 - t) * (1 - t) * 0.9 * flick * grounded * glint });
  }
  back.push(glow([x, y - size * 0.1], [size * 2.5, size * 0.5], FIRE, 0.25 * thrust * grounded));

  const shoreW = size * 9;
  back.push(standing("shore", [x, y - shoreW * (10 / 2048)], shoreW, shoreW * (160 / 2048), 0.5, { alpha: grounded }));

  // Exhaust column from the pad up to the engines.
  const rise = nozzle[1] - y;
  if (trail > 0 && rise > size * 0.3) {
    const n = 12;
    const slope = Math.tan(pitch) * rise;
    const cx = (k: number) => x + (nozzle[0] - x) * k * k * (3 - 2 * k) + slope * k * k * (k - 1);
    const stretch = Math.min(1, (size * 3) / rise);
    for (let i = 0; i < n; i++) {
      const k1 = 1 - i / n, k0 = 1 - (i + 1) / n;
      const x1 = cx(k1), x0 = cx(k0);
      const v0 = (i / n) / Math.max(stretch, 0.5), v1 = ((i + 1) / n) / Math.max(stretch, 0.5);
      if (v0 >= 1) break;
      back.push({ tex: "trail", at: [x1, y + rise * (k0 + k1) / 2], size: [size * 0.55, rise / n], bend: x0 - x1, uv: [0, Math.min(v0, 1) * 0.98, 1, Math.min(v1, 1)], alpha: trail * 0.8 * (1 - smooth(0.5, 1, v0) * (1 - stretch)) });
    }
  }

  const g = mix(0.15, 1, grow);
  const sw = size * 3.4 * g, sh = sw * 0.25 * mix(0.6, 1, grow);
  const cloud = { mode: Mode.churn, param: 1 };
  back.push(glow([x, y + size * 0.3], [size * 4, size * 2.4], FIRE, 0.3 * thrust * flick));
  back.push(standing("smoke-dark", [x, y - 0.004], sw, sh, 0.383, { ...cloud, alpha: thrust < 0.99 ? grow : 0 }));
  back.push(standing("smoke", [x, y - 0.004], sw, sh, 0.383, { ...cloud, alpha: smooth(0, 0.3, grow) * thrust }));

  const th = size * 1.4;
  back.push(standing("tower", [x, y - size * 0.01], th * (490 / 1200), th, 0.27));
  const mast: Vec2 = [x + th * (490 / 1200) * 0.37, y + th * 0.99];
  back.push(glow(mast, size * 0.08, [1, 0.2, 0.1], 0.6 + 0.4 * Math.sin(time * 2)));
  back.push(glow([x + th * 0.12, y + th * 0.55], size * 0.06, [1, 0.8, 0.55], 0.8));
  back.push(glow([x + th * 0.2, y + th * 0.3], size * 0.06, [1, 0.8, 0.55], 0.7));

  front.push(standing("smoke-front", [x, y - 0.006], sw, sh * 0.4, 0.383, { ...cloud, alpha: smooth(0.2, 0.8, grow) * thrust }));
  front.push(glow([x, y + size * 0.15], size * 1.1, FIRE, 0.35 * thrust * flick));
}

function flight({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const out: Sprite[] = [], front: Sprite[] = [];
  const half = st.aspect / 2;

  let size: number, ground: number, padX: number;
  if (st.stacked) {
    ground = clamp(st.heroTop + 0.08, -0.3, 0.14);
    size = clamp(Math.min((0.4 - ground) / 2.8, st.aspect * 0.32), 0.08, 0.2);
    padX = half * 0.5;
  } else {
    const free = Math.min(half - st.heroRight, 1.1);
    size = clamp(free * 0.27, 0.13, 0.21);
    ground = -0.22;
    padX = Math.min(st.heroRight + free * 0.5, half - size * 1.6);
  }
  const thrustOn = smooth(0, 0.5, age);
  const start: Vec2 = [padX, ground + liftoff(age) * size + size / 2];

  // Camera.
  // On narrow screens the camera tilts sooner, clearing the launch site before the text arrives.
  const tilt = st.lane ? 0 : smooth(0.05, 0.6, st.scroll);
  const sky = st.lane ? f : Math.max(f, tilt * 0.16);
  const limbY = (st.lane ? track(K.limb, f) : track(NARROW_LIMB, f)) + (ground + 0.22) * (1 - (st.lane ? smooth(0, 0.14, f) : tilt));
  const air = 1 - smooth(0.05, 0.25, sky);
  b.horizon = [st.lane ? Math.min(half * 0.25, st.contentRight) : 0, limbY, track(K.radius, sky)];
  b.air = [air, 1 + smooth(0.03, 0.24, sky) * 2.2, smooth(0.1, 0.22, sky) * earth, mix(2.2, 1, smooth(0.2, 0.6, f))];
  b.plate = fitDusk(half, ground, padX, time);
  const end = smooth(0.88, 1, f);
  const sunS = st.lane ? st.contentRight - 0.3 + track(K.sunAt, f) * 0.75 - b.horizon[0] * 0.8 : track(K.sunAt, f) * half * 0.8;
  b.sun = [sunS, mix(-0.03, 0.008, smooth(0.93, 1, f)), track(K.reach, f), smooth(0.93, 0.99, f)];
  b.globe = [mix(-0.4, 0.2, f) + Math.sin(time * 0.02) * 0.01, mix(0.8, 1, smooth(0.2, 1, f)), 1, 0.3 * smooth(0.2, 0.4, f)];
  b.shift = [f * 0.08, f * 0.5];
  b.stars = [mix(0.3, 0.9, 1 - air), mix(0.03, 0.5, air)];

  const staged = f >= PHASES.separation;
  const sep = smooth(0, 1, (f - PHASES.separation) / 0.09);
  const meco = smooth(PHASES.separation - 0.02, PHASES.separation - 0.004, f) * (1 - smooth(PHASES.separation + 0.012, PHASES.separation + 0.03, f));
  const thrust = thrustOn * (1 - meco) * (1 - smooth(PHASES.cutoff - 0.03, PHASES.cutoff + 0.02, f));

  let c: Craft;
  if (st.lane) {
    const laneW = Math.min(half - st.contentRight, 0.7);
    const laneX = st.contentRight + laneW * 0.5;
    const go = smooth(0, 0.16, f);
    const base = Math.min(size, laneW * 0.75);
    // Hold the stack steady, then close in gently on the ship once the booster is gone.
    const len = mix(size, base * track(K.size, f) * mix(1, 1.6, smooth(0.42, 0.6, f)) * mix(1, 1.5, end), go);
    let x = mix(start[0], laneX + track(K.drift, f) * laneW, go);
    let y = mix(start[1], track(K.height, f), go);
    x = mix(x, laneX - laneW * 0.05, end);
    y = mix(y, limbY + 0.24, end) + Math.sin(time * 0.5) * 0.004 * smooth(0.75, 0.9, f);
    c = { at: [x, y], pivot: staged ? mix(0.5, SHIP_MID, sep) : 0.5, len, pitch: track(K.pitch, f), alpha: 1 };
    b.shade = [st.contentRight, 0.8 * smooth(0.03, 0.12, f) * (1 - 0.55 * end)];
  } else {
    c = narrowCraft(f, st, start, size, limbY, time);
    const shade = 0.85 * smooth(0.25, 0.7, st.scroll);
    const g = nearest(st.gaps);
    b.window = g ? windowFor(g, shade) : [5, 6, shade];
    if (st.stacked) b.lowShade = [ground - 0.01, 0.8 * (1 - smooth(0.2, 0.6, st.scroll))];
  }

  // The nearby launch site sinks faster than the distant horizon.
  const sink = st.lane ? smooth(0.02, 0.16, f) : smooth(0.05, 0.5, st.scroll);
  const pad: Vec2 = [padX, limbY - Math.pow(sink, 1.5) * 0.9];
  const nozzle = along(c.at, c.pitch, -c.pivot * c.len);
  if (sink < 1) {
    b.fire = [nozzle[0], nozzle[1], thrustOn * air];
    launchSite(out, front, pad, size, easeOut(age / 4.5), thrustOn, nozzle, c.pitch, smooth(0.8, 3, age) * (st.lane ? 1 : 1 - smooth(0.3, 0.8, sink)), time, 1 - smooth(0, 0.3, sink), st.stacked ? 0.3 : 1);
  }
  craft(out, c, f, thrust, time, sink < 1 ? pad[1] : -9);
  out.push(...front);
  return { time, backdrop: b, sprites: out };
}

const mid = (g: Gap) => (g.top + g.bottom) / 2;
const nearest = (gaps: Gap[]) => gaps.reduce<Gap | null>((best, g) => (!best || Math.abs(mid(g)) < Math.abs(mid(best)) ? g : best), null);

/** The caption of a pinned stage fills the top of the screen; the flight happens below it. */
const STAGE_CEILING = 0.14;
function windowFor(g: Gap, shade: number): Vec3 {
  if (g.pinned) {
    const ceiling = Math.min(g.top, 0.5 + Math.min(0, g.bottom + 0.5)) - (0.5 - STAGE_CEILING);
    return [g.bottom, ceiling, shade];
  }
  return [g.at > 0.95 ? -5 : g.bottom, g.top, shade];
}

function narrowCraft(f: number, st: Stage, start: Vec2, size: number, limb: number, time: number): Craft {
  const half = st.aspect / 2;
  // Liftoff: straight up and out through the top of the screen.
  if (f < 0.17) {
    const climb = st.scroll * st.scroll * 2 + st.scroll * 0.3;
    return { at: [start[0] + climb * 0.05, start[1] + climb], pivot: 0.5, len: size, pitch: climb * 0.08, alpha: 1 };
  }
  const g = nearest(st.gaps);
  const none: Craft = { at: [0, 9], pivot: 0.5, len: 0.1, pitch: 0, alpha: 0 };
  if (!g) return none;
  const staged = f >= PHASES.separation;
  const len = clamp(st.aspect * 0.34, 0.11, 0.2);

  if (g.pinned) {
    // One continuous arc: up through the bottom edge, over, and out through the right edge.
    const t = clamp(track(PASS, f));
    if (t <= 0 || t >= 1) return none;
    const lift = Math.min(0, g.top - 0.5) + Math.max(0, g.bottom + 0.5);
    const p0: Vec2 = [-half * 0.8, -0.5 - len], p1: Vec2 = [-half * 0.3, 0.0], p2: Vec2 = [half + len, 0.02];
    const u = 1 - t;
    const at: Vec2 = [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1] + lift];
    const dx = u * (p1[0] - p0[0]) + t * (p2[0] - p1[0]), dy = u * (p1[1] - p0[1]) + t * (p2[1] - p1[1]);
    const sep = smooth(0, 1, (f - PHASES.separation) / 0.09);
    return { at, pivot: staged ? mix(0.5, SHIP_MID, sep) : 0.5, len, pitch: Math.atan2(dx, dy), alpha: 1, narrow: true };
  }

  const h = g.top - g.bottom;
  const shipLen = clamp(Math.min(h * 1.1, st.aspect * 0.75), 0.2, 0.4);
  const reach = half + shipLen * 0.3;
  if (g.at > 0.95) {
    // Arrival: glide in from the left and settle above the limb.
    const t = easeOut((f - 0.9) / 0.1);
    const y = Math.min(Math.max(limb + 0.13, g.bottom + 0.1), g.top - 0.08) + Math.sin(time * 0.5) * 0.004;
    return { at: [mix(-reach, -half * 0.1, t), y], pivot: SHIP_MID, len: shipLen, pitch: 1.4, alpha: t > 0 ? 1 : 0, narrow: true };
  }
  // A pass: cross the band from edge to edge as it scrolls by.
  const t = (mid(g) + 0.45) / 0.9;
  if (t <= 0 || t >= 1) return none;
  const pitch = 1.35;
  const x = mix(-reach, reach, t);
  return { at: [x, mid(g) + (x / Math.tan(pitch)) * 0.5], pivot: SHIP_MID, len: shipLen, pitch, alpha: 1, narrow: true };
}

function night({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const rise = easeOut(age / 3);
  const dawn = smooth(0.6, 1, f);
  const limb = mix(st.stacked ? -0.3 : -0.2, -0.56, smooth(0, 0.2, f)) + dawn * 0.26 - (1 - rise) * 0.05;
  b.horizon = [0, limb, 2.5];
  b.air = [0, 1, earth, 1];
  b.sun = [mix(half * 0.95, 0, dawn), mix(-0.03, 0.008, smooth(0.8, 1, f)), mix(st.stacked ? 0.18 : 0.28, 0.7, dawn), smooth(0.85, 1, f)];
  b.globe = [mix(-0.3, 0.3, f) + Math.sin(time * 0.02) * 0.01, 1, 1.1, 0.35];
  b.shift = [0.6, 0.2 + f * 0.3];
  b.window = [5, 6, 0.85 * smooth(0.1, 0.7, st.covered)];
  return { time, backdrop: b, sprites: [] };
}

const DRIFT_FRAMES = 24;
function driftFrame(i: number, at: Vec2, h: number, pitch: number, alpha: number): Sprite {
  const k = ((i % DRIFT_FRAMES) + DRIFT_FRAMES) % DRIFT_FRAMES;
  const u = (k % 8) / 8, v = Math.floor(k / 8) / 3;
  return { tex: "drift", uv: [u, v, u + 1 / 8, v + 1 / 3], at, size: [h * 0.4, h], angle: pitch, alpha, color: [0.85, 0.85, 0.88] };
}

function lost({ time, age, pointer, homeward, depart }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  b.horizon = [0, -50, 2];
  b.air = [0, 1, 0, 1];
  b.globe = [0, 1, 1, 0.4];
  b.shade = st.stacked ? [0, 0] : [st.heroRight, 0.7];
  if (st.stacked) b.lowShade = [st.heroTop + 0.04, 0.8];
  b.shift = [-0.5 + time * 0.002 + pointer[0] * 0.01, 0.3 + pointer[1] * 0.01];
  b.stars = [0.9, 0];
  b.exposure = mix(0.4, 1, easeOut(age / 1.5));
  const out: Sprite[] = [];

  // Earth, small and far away.
  const earth: Vec2 = st.stacked ? [-half * 0.65, st.heroTop + 0.08] : [Math.min(st.heroRight + 0.05, half * 0.2), -0.34];
  out.push({ tex: "far-earth", at: earth, size: [0.05, 0.05] });

  const room = 0.4 - st.heroTop;
  const h = st.stacked ? Math.min(0.34, st.aspect * 0.62, room * 0.85) : 0.5;
  let at: Vec2 = [(st.stacked ? 0.04 : Math.max(half * 0.48, st.heroRight + 0.32)) + Math.sin(time * 0.09) * 0.012,
    (st.stacked ? st.heroTop + room * 0.6 : 0.03) + Math.sin(time * 0.07 + 1) * 0.01];
  const tumble = -0.9 + time * 0.08;
  const home = Math.atan2(earth[0] - at[0], earth[1] - at[1]);
  // Turn the short way round.
  const delta = Math.atan2(Math.sin(home - tumble), Math.cos(home - tumble));
  const pitch = tumble + delta * homeward;
  at = along(at, pitch, depart * depart * 0.14);

  const tail = along(at, pitch, -h * 0.43);
  if (depart > 0) {
    out.push(exhaust(undefined, tail, pitch, h * 0.3, h * 0.9, { mode: Mode.cone, color: [0.7, 0.8, 1], alpha: depart }));
    out.push(glow(tail, h * 0.4, [0.9, 0.9, 1], depart));
  }
  const frame = time * 0.35 + 4;
  const i = Math.floor(frame);
  out.push(driftFrame(i, at, h, pitch, 1), driftFrame(i + 1, at, h, pitch, frame - i));

  const burst = Math.sin(Math.PI * clamp(homeward));
  const idle = (time % 11) / 11;
  const puff = (d: number, side: number, amt: number) => {
    if (amt > 0.01) out.push(exhaust(undefined, along(at, pitch, d * h, side * h * 0.08), pitch - side * Math.PI / 2, h * 0.12, h * 0.3, { mode: Mode.cone, color: [0.7, 0.78, 0.9], alpha: amt * 0.6 }));
  };
  puff(0.25, 1, burst);
  puff(-0.3, -1, burst);
  puff(0.15, -1, smooth(0.5, 0.55, idle) * (1 - smooth(0.6, 0.75, idle)) * 0.7 * (1 - homeward));
  const blink = Math.pow(Math.max(0, Math.sin(time * 1.6)), 12);
  out.push(glow(along(at, pitch, 0.05 * h), 0.05, [1, 0.55, 0.3], blink));
  out.push(glow(along(at, pitch, 0.05 * h), 0.012, [1, 0.8, 0.6], blink));

  // Ice crystals drifting past at different depths.
  for (let k = 0; k < 18; k++) {
    const depth = (k % 3) / 2;
    const r1 = (k * 0.618034) % 1, r2 = (k * 0.7548777) % 1;
    const w = st.aspect + 0.2;
    const x = ((((r1 * w + time * (0.004 + depth * 0.012)) % w) + w) % w) - w / 2 + pointer[0] * 0.05 * (depth + 0.2);
    const y = r2 * 1.1 - 0.55 + pointer[1] * 0.04 * (depth + 0.2);
    out.push(glow([x, y], 0.005 + depth * depth * 0.022, [0.6, 0.7, 0.85], 0.45 - depth * 0.3));
  }
  return { time, backdrop: b, sprites: out };
}

export function direct(name: ShotName, input: Input, stage: Stage): Frame {
  switch (name) {
    case "flight": return flight(input, stage);
    case "night": return night(input, stage);
    case "lost": return lost(input, stage);
    default: {
      const unknown: never = name;
      throw new Error(`Unknown shot ${unknown}`);
    }
  }
}
