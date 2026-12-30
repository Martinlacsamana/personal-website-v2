import { PHASES } from "../phases";
import { craft, openness, separation, thrustAt, type Craft } from "./craft";
import { launchSite, SMOKE_AMBIENT } from "./launch";
import { clamp, easeOut, mix, smooth, track, type Keys, type Vec2, type Vec4 } from "./math";
import { SHIP_MID } from "./mesh";
import { along, LIGHT, mixLight } from "./parts";
import { Mode, type Frame, type Sprite } from "./renderer";
import { backdrop, type Gap, type Input, type Stage } from "./shot";
import type { Body, Lighting } from "./vehicle";

const K = {
  // The camera follows the climb until the ground is gone, then the horizon returns.
  limb: [[0, -0.22], [0.03, -0.27], [0.08, -0.55], [0.12, -0.88], [0.14, -0.88], [0.22, -0.42], [0.3, -0.36], [0.48, -0.36], [0.56, -0.3], [0.68, -0.34], [0.78, -0.3], [0.88, -0.36], [1, -0.2]],
  // Nearly flat through the bloom; curvature builds toward orbit.
  radius: [[0.15, 60], [0.3, 14], [0.48, 8], [0.7, 4.5], [1, 2.6]],
  pitch: [[0, 0], [0.03, 0.01], [0.12, 0.12], [0.22, 0.3], [0.3, 0.45], [0.42, 0.65], [0.55, 0.95], [0.75, 1.2], [1, 1.4]],
  height: [[0.1, 0.14], [0.22, 0.2], [0.3, 0.24], [0.42, 0.2], [0.54, -0.08], [0.7, 0.24], [0.8, 0.0], [0.9, 0.14]],
  drift: [[0.1, -0.05], [0.3, 0.1], [0.42, 0.12], [0.54, -0.15], [0.7, 0.18], [0.8, -0.12], [0.9, 0.05]],
  size: [[0, 1], [0.12, 0.95], [0.3, 0.85], [0.42, 0.9], [0.56, 1.45], [0.9, 1.5], [1, 2.2]],
  roll: [[0, 2.0], [0.1, 2.0], [0.3, 2.6], [0.5, 3.4], [0.7, 5.2], [0.9, 7.0], [1, 8.2]],
  // Lighting of the Earth: afterglow, daylight, night, then sunrise.
  reach: [[0.2, 1.0], [0.3, 1.1], [0.55, 1.8], [0.68, 1.4], [0.78, 0.7], [0.9, 0.6], [1, 0.9]],
  depth: [[0.2, 0.12], [0.3, 0.16], [0.45, 0.3], [0.56, 0.9], [0.68, 0.8], [0.78, 0.3], [0.9, 0.06], [1, 0.14]],
  warm: [[0.2, 1], [0.35, 0.9], [0.56, 0.15], [0.68, 0.3], [0.78, 0.8], [1, 1]],
  sunAt: [[0.2, 0.3], [0.3, 0.15], [0.56, 0.5], [0.66, 0.2], [0.78, -1.6], [0.86, -1.8]],
} satisfies Record<string, Keys>;

const NARROW_LIMB: Keys = [[0, -0.22], [0.2, -0.6], [0.27, -0.4], [0.48, -0.4], [0.54, -0.6], [0.66, -0.5], [0.7, -0.3], [0.76, -0.6], [0.93, -0.62], [1, -0.26]];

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

function lightAt(f: number): Lighting {
  let l = mixLight(LIGHT.dusk, LIGHT.high, smooth(0.08, 0.26, f));
  l = mixLight(l, LIGHT.day, smooth(0.42, 0.56, f));
  l = mixLight(l, LIGHT.night, smooth(0.68, 0.78, f));
  return mixLight(l, LIGHT.dawn, smooth(0.9, 1, f));
}

/** Cloud layers that sweep down past the camera during the climb. `t` runs 0..1 over the passage. */
function decks(back: Sprite[], front: Sprite[], t: number, aspect: number, scrim: number) {
  if (t <= 0 || t >= 1) return;
  const layers = [[0.0, 1.0, 0.2, 0.5], [0.3, 1.2, -0.2, 0.6], [0.55, 1.5, 0.3, 0.9], [0.8, 1.0, 0.1, 0.5]];
  layers.forEach(([start, scale, x, near], i) => {
    const k = (t - start * 0.6) / 0.58;
    if (k <= 0 || k >= 1) return;
    const w = Math.max(aspect, 0.8) * 1.3 * scale, h = w * 0.27;
    const y = mix(0.55 + h / 2, -0.55 - h / 2, k);
    const warm = 1 - i / layers.length;
    const s: Sprite = {
      tex: "deck", mode: Mode.cloud, at: [x * aspect * 0.5, y], size: [w, h * mix(0.55, 0.8, near)],
      uv: i % 2 ? [1, 0, 0, 1] : [0, 0, 1, 1], color: [mix(0.35, 0.85, warm), mix(0.45, 0.6, warm), mix(0.75, 0.6, warm)],
      alpha: mix(0.6, 0.35, i / layers.length) * smooth(0, 0.15, k), scrim,
    };
    (near > 0.8 ? front : back).push(near > 0.8 ? { ...s, alpha: 0.25 } : s);
  });
}

export function flight({ progress: f, time, age, earth }: Input, st: Stage): Frame {
  const b = backdrop();
  const out: Sprite[] = [], front: Sprite[] = [], bodies: Body[] = [];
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
  const g = nearest(st.gaps);

  // Camera. On narrow screens it is paced by the first screen of scrolling.
  const follow = st.lane ? 0 : smooth(0.05, 0.75, st.scroll);
  const sky = st.lane ? f : Math.max(f, follow * 0.13 + smooth(0.6, 1.4, st.scroll) * 0.08);
  let limbY: number;
  if (st.lane) limbY = track(K.limb, f) + (ground + 0.22) * (1 - smooth(0, 0.1, f));
  else if (f < 0.2) limbY = mix(ground, -0.95, follow) + (track(NARROW_LIMB, 0.2) + 0.95) * smooth(0.15, 0.2, f) * follow;
  else limbY = track(NARROW_LIMB, f);
  if (!st.lane && g && !g.pinned && g.at > 0.95) limbY = Math.min(limbY, g.top - 0.16);

  const air = 1 - smooth(0.07, 0.28, sky);
  const gone = st.lane ? smooth(0.03, 0.12, f) : follow;
  b.horizon = [st.lane ? Math.min(half * 0.25, st.contentRight) : 0, limbY, track(K.radius, sky)];
  b.air = [air, 1 + smooth(0.06, 0.27, sky) * 2.4, smooth(0.13, 0.22, sky) * earth, mix(3, 1, smooth(0.18, 0.6, f))];
  b.plate = fitDusk(half, ground, padX, time);

  // Sun and daylight.
  const end = smooth(0.88, 1, f);
  const dawn = f > 0.87;
  const laneW = Math.min(half - st.contentRight, 0.7);
  const laneX = st.contentRight + laneW * 0.5;
  const anchor = st.lane ? laneX - b.horizon[0] : 0;
  const sunS = dawn ? anchor + (st.lane ? 0.05 : half * 0.4) : (st.lane ? anchor : 0) + track(K.sunAt, f) * (st.lane ? 1 : 0.6);
  const rise = smooth(0.93, 1, f);
  const reach = track(K.reach, f) * (dawn ? smooth(0.87, 0.95, f) + 0.01 : 1);
  b.sun = [sunS, mix(-0.03, 0.008, rise), reach, smooth(0.94, 0.995, f)];
  b.light = [track(K.depth, f), track(K.warm, f), mix(mix(0.9, 1.1, smooth(0.3, 0.55, f)), 0.85, end), dawn ? 0.8 * rise : 0.5];
  const night = smooth(0.68, 0.78, f);
  b.globe = [mix(-0.5, 0.15, smooth(0.15, 1, f)) + Math.sin(time * 0.03) * 0.015, mix(0.8, 1, smooth(0.2, 1, f)), mix(1, 1.5, night), 0.2 * smooth(0.2, 0.4, f) * mix(0.6, 1.3, night) * (1 - 0.7 * rise)];
  b.shift = [f * 0.5, f * 0.6];
  b.stars = [mix(0.3, 0.9, 1 - air), mix(0.03, 0.5, air)];

  const thrust = thrustOn * thrustAt(f);
  const sep = smooth(0, 1, separation(f));
  const pivot = f >= PHASES.separation ? mix(0.5, SHIP_MID, sep) : 0.5;
  const roll = track(K.roll, f) + Math.sin(time * 0.15) * 0.25 * smooth(0.4, 0.6, f);
  const lean = mix(0, 0.22, smooth(0.1, 0.6, f)) + Math.sin(f * 9) * 0.08 * smooth(0.4, 0.6, f);

  let c: Craft | null;
  if (st.lane) {
    const go = smooth(0, 0.12, f);
    const base = Math.min(size, laneW * 0.75);
    const len = mix(size, base * track(K.size, f), go);
    let x = mix(start[0], laneX + track(K.drift, f) * laneW, go);
    let y = mix(start[1], track(K.height, f), go);
    x = mix(x, laneX - laneW * 0.08, end);
    y = mix(y, limbY + 0.22, end) + Math.sin(time * 0.5) * 0.004 * smooth(0.75, 0.9, f);
    c = { at: [x, y], pivot, len, pitch: track(K.pitch, f), roll, lean, bloom: 4, scrim: 0.85 * smooth(0.04, 0.1, f) };
    b.shade = [st.contentRight, 0.8 * smooth(0.03, 0.1, f) * (1 - 0.6 * end)];
    decks(out, front, (f - 0.05) / 0.2, st.aspect, 0.9);
  } else {
    c = narrowCraft(f, st, g, { at: start, pivot, len: size, pitch: 0, roll, lean, bloom: 2.4, scrim: 0.7 }, limbY, time);
    const shade = 0.85 * smooth(0.5, 1.0, st.scroll);
    b.window = g ? windowFor(g, shade) : [5, 6, shade];
    if (st.stacked) b.lowShade = [ground - 0.01, 0.8 * (1 - smooth(0.2, 0.6, st.scroll))];
    decks(out, front, (st.scroll - 0.2) / 1.1, st.aspect, 0.9);
  }

  // The launch site stays planted on the horizon.
  let firelight: Vec4 | undefined;
  if (gone < 1 && c) {
    const nozzle = along(c.at, c.pitch, -c.pivot * c.len);
    b.fire = [nozzle[0], nozzle[1], thrustOn * air * (1 - openness(f))];
    firelight = launchSite(out, front, {
      pad: [padX, limbY], size, age, time, thrust: thrustOn, nozzle, pitch: c.pitch,
      trail: smooth(0.8, 3, age) * (1 - smooth(0.6, 1, gone)), glint: st.stacked ? 0.3 : 1, away: gone,
    });
  }
  if (c) craft(out, bodies, c, f, thrust, lightAt(f), time, gone < 1 ? limbY : -9);
  return { time, backdrop: b, sprites: out, bodies, front, firelight, ambient: SMOKE_AMBIENT };
}

const mid = (g: Gap) => (g.top + g.bottom) / 2;
const nearest = (gaps: Gap[]) => gaps.reduce<Gap | null>((best, g) => (!best || Math.abs(mid(g)) < Math.abs(mid(best)) ? g : best), null);

/** Top of a pinned stage on screen. */
const stageTop = (g: Gap) => Math.min(g.top, Math.max(0.5, g.bottom + 1));
/** 0 when a pinned stage locks, 1 when it lets go. */
const held = (g: Gap) => (g.top - 0.5) / Math.max(0.01, g.top - g.bottom - 1);

function windowFor(g: Gap, shade: number): [number, number, number] {
  if (g.pinned) return [g.bottom, stageTop(g) - g.caption - 0.01, shade];
  return [g.at > 0.95 ? -5 : g.bottom, g.top, shade];
}

function narrowCraft(f: number, st: Stage, g: Gap | null, c: Craft, limb: number, time: number): Craft | null {
  const half = st.aspect / 2;
  // Liftoff: the camera follows for half a screen, then lets the rocket go.
  if (f < 0.2) {
    const s = st.scroll;
    const held = Math.min(c.at[1] + s * 0.25, 0.22);
    const release = Math.max(0, s - 0.45);
    const y = Math.max(c.at[1], held) + release * release * 3 + release * 0.3;
    if (y > 1.2) return null;
    return { ...c, at: [c.at[0] - s * 0.05, y], pitch: s * 0.15, pivot: 0.5, scrim: 0 };
  }
  if (!g) return null;

  if (g.pinned) {
    // In from the left edge above the limb, across the open stage, and out to the right as it unpins.
    const t = clamp((held(g) + 0.2) / 1.25);
    if (t <= 0 || t >= 1) return null;
    const len = clamp(st.aspect * 0.36, 0.12, 0.2);
    const top = stageTop(g) - g.caption, floor = Math.max(stageTop(g) - 1, limb);
    const room = top - floor;
    const reach = half + len * 0.6;
    // Ease through the middle so separation lingers near center.
    const e = t + Math.sin(t * Math.PI * 2) * 0.07;
    const x = mix(-reach, reach, e);
    const y0 = floor + room * 0.4, y1 = floor + room * 0.75;
    const y = mix(y0, y1, 1 - (1 - e) * (1 - e));
    const pitch = Math.atan2(reach * 2, (y1 - y0) * 2 * (1 - e) + 0.12);
    return { ...c, at: [x, y], len, pitch: Math.min(pitch, 1.4), scrim: 0.6, gain: 0.7 };
  }

  const h = g.top - g.bottom;
  const len = clamp(Math.min(h * 1.3, st.aspect * 0.85), 0.22, 0.45);
  const reach = half + len * 0.28;
  if (g.at > 0.95) {
    // Arrival: glide in from the left and settle above the limb.
    const t = easeOut((g.bottom + 1.1) / 0.6);
    const y = Math.min(Math.max(limb + 0.14, g.bottom + 0.1), g.top - 0.07) + Math.sin(time * 0.5) * 0.004;
    return t > 0 ? { ...c, at: [mix(-reach, -half * 0.15, t), y], pivot: SHIP_MID, len, pitch: 1.42, scrim: 0 } : null;
  }
  // A pass: cross the band while it moves through the middle of the screen.
  const t = (mid(g) + 0.3) / 0.6;
  if (t <= 0 || t >= 1) return null;
  const x = mix(-reach, reach, t);
  return { ...c, at: [x, mid(g) + (t - 0.5) * h * 0.3], pivot: SHIP_MID, len, pitch: 1.35, scrim: 0 };
}
