import { PHASES } from "../phases";
import { bloomAt, craft, openness, staged, thrustAt, type Craft } from "./craft";
import { FIRE, ignition, launchSite, RELEASE, SMOKE_AMBIENT } from "./launch";
import { clamp, mix, smooth, track, type Keys, type Vec2, type Vec3, type Vec4 } from "./math";
import { SHIP_MID } from "./mesh";
import { along, DECK_ASPECT, glow, LIGHT, mixLight, wisp, WISP_ASPECT } from "./parts";
import { Mode, type Backdrop, type Frame, type Sprite } from "./renderer";
import { backdrop, type Gap, type Input, type Stage } from "./shot";
import type { Body, Lighting } from "./vehicle";

const K = {
  // The camera follows the climb until the ground is gone, then the horizon returns and stays low under the text.
  limb: [[0, -0.22], [0.03, -0.27], [0.08, -0.55], [0.12, -0.88], [0.14, -0.88], [0.22, -0.42], [0.3, -0.38], [0.48, -0.38], [0.56, -0.42], [0.68, -0.44], [0.76, -0.12], [0.8, -0.1], [0.87, -0.36], [0.94, -0.26], [1, -0.2]],
  // Nearly flat through the bloom; curvature builds toward orbit.
  radius: [[0.15, 60], [0.3, 14], [0.48, 8], [0.7, 4.5], [1, 2.6]],
  pitch: [[0, 0], [0.03, 0.01], [0.12, 0.14], [0.2, 0.32], [0.3, 0.48], [0.42, 0.78], [0.55, 0.95], [0.75, 1.12], [0.9, 1.2], [1, 1.18]],
  height: [[0.1, 0.12], [0.16, 0.08], [0.22, 0.16], [0.3, 0.22], [0.36, 0.22], [0.42, 0.16], [0.47, 0.13], [0.55, -0.08], [0.7, 0.18], [0.8, 0.02], [0.9, 0.0]],
  drift: [[0.1, -0.05], [0.3, 0.1], [0.36, 0.12], [0.42, 0.06], [0.47, 0.08], [0.55, 0.0], [0.7, 0.15], [0.8, 0.05], [0.9, 0.05]],
  // The camera closes in through the clouds, for separation, and again for the finale.
  size: [[0, 1], [0.06, 1.05], [0.12, 1.6], [0.22, 1.6], [0.3, 1.05], [0.32, 1.1], [0.37, 1.45], [0.42, 1.9], [0.47, 1.85], [0.56, 1.6], [0.7, 1.7], [0.84, 2.0], [1, 3.5]],
  // Keeps the steel flank and the edge of the heat shield toward the camera.
  roll: [[0, 2.1], [0.1, 2.15], [0.3, 2.3], [0.45, 2.35], [0.6, 2.25], [0.75, 2.4], [0.88, 2.25], [1, 2.3]],
  lean: [[0, 0], [0.08, 0.05], [0.16, 0.3], [0.28, 0.12], [0.42, -0.2], [0.55, 0.15], [0.7, 0.25], [0.84, 0.1], [1, 0.3]],
  // Lighting of the Earth: afterglow, daylight, night, then sunrise.
  reach: [[0.2, 1.0], [0.3, 1.1], [0.55, 1.8], [0.68, 1.4], [0.76, 1.1], [0.88, 1.2], [1, 0.85]],
  depth: [[0.2, 0.12], [0.3, 0.16], [0.45, 0.3], [0.56, 0.9], [0.68, 0.8], [0.75, 0.12], [0.86, 0.2], [1, 0.16]],
  warm: [[0.2, 1], [0.35, 0.9], [0.56, 0.15], [0.68, 0.3], [0.75, 0.9], [1, 1]],
  sunAt: [[0.2, 0.3], [0.3, 0.15], [0.56, 0.5], [0.66, 0.2], [0.74, -0.6]],
  // Over land early on, drifting steadily out over open ocean for sunrise.
  pan: [[0.15, 0.6], [0.5, 0.15], [0.75, -0.35], [1, -0.75]],
} satisfies Record<string, Keys>;

/** Height of the limb in the shallow band that carries the flight on narrow screens. */
const BAND = -0.44;
const NARROW_LIMB: Keys = [[0, -0.22], [0.2, -0.5], [0.27, -0.42], [0.48, -0.42], [0.52, BAND], [0.66, BAND], [0.7, -0.28], [0.74, BAND], [0.78, -0.3], [0.82, -0.25], [0.87, BAND], [0.92, -0.3], [1, -0.2]];

/** Height gained after release, in vehicle lengths. Accelerates, then settles into a slow climb. */
export function liftoff(age: number) {
  const t = Math.max(0, age - RELEASE);
  const burst = 0.85 * (1 - Math.exp(-Math.pow(t / 3.2, 1.7)));
  return 0.12 + burst + 0.08 * (1 - Math.exp(-t / 40));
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
  // Swing the key around the side on its way down to the rising sun.
  l = mixLight(l, { ...LIGHT.dawn, key: [1, 0, 0.2] }, smooth(0.86, 0.91, f));
  return mixLight(l, LIGHT.dawn, smooth(0.91, 0.95, f));
}

/** [start, x, scale, opacity, in front, flip]. Banks of cloud that rush past the lens on the way up. */
const WISPS: [number, number, number, number, boolean, boolean][] = [
  [0.0, 0.3, 1.4, 0.6, true, false],
  [0.3, 0.5, 1.1, 0.4, false, true],
  [0.5, 0.4, 1.6, 0.35, true, false],
];

/**
 * The climb through cloud: one sea of cloud that the camera breaks out over and then leaves below,
 * with a few loose banks passing the lens. `t` runs 0..1. Returns how much of the sky the sea covers.
 */
function decks(b: Backdrop, back: Sprite[], front: Sprite[], t: number, aspect: number, focus: number, scrim: number, low: boolean) {
  if (t <= 0 || t >= 1) return 0;
  const cover = smooth(0.05, 0.35, t) * (1 - smooth(0.62, 0.95, t));
  const h = Math.max(aspect * DECK_ASPECT, 0.75) * mix(1.25, 1.05, t), w = h / DECK_ASPECT;
  const slack = Math.max(0, (w - aspect) / 2);
  b.deck = { at: [track([[0, 0.35], [0.35, 0.02], [0.65, -0.14], [1, -0.4]], t), w, h, cover], x: clamp(focus - w * 0.3, -slack, slack) };
  WISPS.forEach(([start, x, scale, alpha, near, flip], i) => {
    if (low && i === 1) return;
    const k = (t - start) / 0.45;
    if (k <= 0 || k >= 1) return;
    const ww = Math.max(aspect, 0.9) * scale, wh = ww * WISP_ASPECT * 1.3;
    const color: Vec3 = [mix(1.15, 0.8, i / 2), mix(0.85, 0.8, i / 2), mix(0.7, 1, i / 2)];
    (near ? front : back).push({
      tex: "clouds", mode: Mode.cloud, at: [x * aspect * 0.5, mix(0.5 + wh / 2, -0.5 - wh / 2, k)], size: [ww, wh],
      uv: wisp(flip), params: [near ? 2.5 : 1], color, alpha: alpha * Math.sin(k * Math.PI), scrim,
    });
  });
  return cover;
}

export function flight({ progress: f, time, age, earth, tier }: Input, st: Stage): Frame {
  const b = backdrop();
  const glows: Sprite[] = (b.glows = []);
  const low = tier === 0;
  const out: Sprite[] = [], front: Sprite[] = [], bodies: Body[] = [];
  const half = st.aspect / 2;

  let size: number, ground: number, padX: number;
  if (st.stacked) {
    ground = clamp(st.heroTop + 0.08, -0.3, 0.14);
    size = clamp(Math.min((0.4 - ground) / 2.3, st.aspect * 0.4), 0.08, 0.24);
    padX = half * 0.42;
  } else {
    const free = Math.min(half - st.heroRight, 1.1);
    size = clamp(free * 0.36, 0.15, 0.28);
    ground = -0.27;
    padX = Math.min(st.heroRight + free * 0.5, half - size * 1.3);
  }
  const thrustOn = ignition(age);
  const start: Vec2 = [padX, ground + liftoff(age) * size + size / 2];
  const g = nearest(st.gaps);
  const arrival = st.gaps.find((q) => q.at > 0.95);

  // Camera. On narrow screens it is paced by the first screen of scrolling.
  const follow = st.lane ? 0 : smooth(0.05, 0.75, st.scroll);
  const sky = st.lane ? f : Math.max(f, follow * 0.13 + smooth(0.6, 1.4, st.scroll) * 0.08);
  let limbY: number;
  if (st.lane) limbY = track(K.limb, f) + (ground + 0.22) * (1 - smooth(0, 0.1, f));
  else if (f < 0.2) limbY = mix(ground, -0.95, follow) + (track(NARROW_LIMB, 0.2) + 0.95) * smooth(0.15, 0.2, f) * follow;
  else limbY = track(NARROW_LIMB, f);
  // On narrow screens the Earth rises into the closing shot only behind the footer text.
  if (!st.lane && f > 0.84) {
    const limit = Math.max(-0.6, Math.min(limbY, arrival ? arrival.top - 0.14 : BAND));
    limbY = mix(limbY, limit, smooth(0.84, 0.9, f));
  }

  // The band is held back while text passes over it.
  const quiet = st.lane ? 0 : smooth(0.45, 0.48, f) * (1 - clearance(g, BAND, 0.08));
  const air = 1 - smooth(0.07, 0.28, sky);
  const gone = st.lane ? smooth(0.03, 0.12, f) : follow;
  b.horizon = [st.lane ? Math.min(half * 0.25, st.contentRight) : 0, limbY, track(K.radius, sky)];
  b.air = [air, 1 + smooth(0.06, 0.27, sky) * 2.4, smooth(0.13, 0.22, sky) * earth * (1 - 0.45 * quiet), mix(3, 1, smooth(0.18, 0.6, f)) + 1.5 * smooth(0.74, 0.8, f) * (1 - smooth(0.84, 0.98, f))];
  b.plate = fitDusk(half, ground, padX, time);

  // Sun and daylight. Daylight fades, then dawn gathers behind the highlights and opens into the finale.
  const end = smooth(0.84, 0.98, f);
  const dawn = f > 0.745;
  const laneW = Math.min(half - st.contentRight, 0.7);
  const laneX = st.contentRight + laneW * 0.5;
  const anchor = st.lane ? laneX - b.horizon[0] : 0;
  const sunS = dawn ? (st.lane ? half * 0.12 - b.horizon[0] : -half * 0.2) : anchor + track(K.sunAt, f) * (st.lane ? 1 : 0.6);
  const rise = smooth(st.lane ? 0.89 : 0.88, 0.95, f);
  b.sunGain = (dawn ? 0.8 * smooth(0.75, 0.84, f) + 0.2 * smooth(0.86, 0.96, f) : 1 - smooth(0.68, 0.74, f)) * (1 - 0.3 * quiet);
  b.sun = [sunS, mix(-0.02, 0.006, rise), track(K.reach, f), rise];
  b.light = [track(K.depth, f), track(K.warm, f), mix(mix(0.9, 1.1, smooth(0.3, 0.55, f)), 1.1, end), dawn ? 0.9 * rise : 0.5];
  const night = smooth(0.68, 0.78, f);
  b.globe = [track(K.pan, f) + Math.sin(time * 0.03) * 0.015, mix(0.8, 0.75, smooth(0.5, 1, f)), mix(1, 1.5, night) * (1 - 0.4 * rise), 0.15 * smooth(0.2, 0.4, f) * mix(0.6, 1.3, night) * (1 - 0.85 * rise)];
  // Cities come on cluster by cluster as the highlights pass.
  b.kindled = 3 * clamp((f - PHASES.cutoff + 0.02) / 0.1) * (1 - smooth(0.88, 0.95, f));
  b.shift = [f * 0.5, f * 0.6];
    const climb = st.lane ? (f - 0.04) / 0.25 : (st.scroll - 0.1) / 1.0;
  const cover = decks(b, out, front, climb, st.aspect, st.lane ? laneX : 0, st.lane ? 0.9 : 0, low);
  // Stars come out only once the clouds are behind.
  b.stars = [mix(0.3, 0.9, 1 - air) * (1 - 0.6 * rise) * (climb > 0 ? smooth(0.7, 1, climb) : 1) * (1 - cover), mix(0.03, 0.5, air)];

  const thrust = thrustOn * thrustAt(f);
  const sep = smooth(0, 1, staged(f));
  const pivot = f >= PHASES.separation ? mix(0.5, SHIP_MID, sep) : 0.5;
  const roll = track(K.roll, f) + Math.sin(time * 0.15) * 0.1 * smooth(0.4, 0.6, f);
  const lean = track(K.lean, f);
  const opened = bloomAt(f);
  const arc = sunS / b.horizon[2];
  const sun: Vec2 = [b.horizon[0] + Math.sin(arc) * b.horizon[2], limbY - b.horizon[2] * (1 - Math.cos(arc))];

  let c: Craft | null;
  if (st.lane) {
    const go = smooth(0, 0.12, f);
    // The closer hero framing eases back once the climb is under way.
    const base = Math.min(size * 0.75, laneW * 0.75);
    const len = mix(size, base * track(K.size, f), go);
    let x = mix(start[0], laneX + track(K.drift, f) * laneW, go);
    let y = mix(start[1], track(K.height, f), go);
    // Cross in front of the rising sun and settle just beyond it.
    const [sunX, sunY] = sun;
    const cross = clamp((f - 0.91) / 0.09);
    const ship = len * 0.43;
    const restX = Math.min(sunX + ship * 0.42, half - ship * 0.65);
    const restY = Math.max(Math.min(sunY + ship * 0.32, (arrival?.top ?? 0.1) - ship * 0.3), sunY + 0.06);
    x = mix(x, mix(sunX - (restX - sunX), restX, mix(cross, smooth(0, 1, cross), 0.5)), end);
    // Level with the disc through the middle of the crossing, then climbing away.
    y = mix(y, mix(sunY + 0.005, restY, smooth(0.5, 1, cross)) - 0.02 * (1 - smooth(0, 0.5, cross)), end) + Math.sin(time * 0.5) * 0.004 * smooth(0.75, 0.9, f);
    let shown = len, pitch = track(K.pitch, f), edge = mix(st.contentRight, Math.min(st.contentRight, x - ship * 0.9), end);
    if (st.dock) {
      // Swing into the opening beside the current role.
      const { at, width, left, amount } = st.dock;
      x = mix(x, at[0] + width * 0.12, amount);
      y = mix(y, at[1], amount) - Math.sin(amount * Math.PI) * 0.06;
      shown = mix(len, width * 1.15, amount);
      pitch = mix(pitch, 1.05, amount);
      edge = mix(edge, left, amount);
    }
    // Give way to a section that spans the corridor: ride ahead of it, glide out, and come back in beneath it.
    const reach = ship * 0.45;
    let clear = 1;
    for (const wide of st.blocks ?? []) {
      const center = (wide.top + wide.bottom) / 2 - y, above = center < 0;
      const away = smooth(-0.2, 0.25, above ? wide.top - (y - reach) : y + reach - wide.bottom);
      if (away <= 0) continue;
      y = above ? Math.max(y, Math.min(wide.top + reach, 0.36)) : Math.min(y, Math.max(wide.bottom - reach, -0.36));
      x = mix(x, half + ship * 0.8, away);
      pitch = mix(pitch, 1.4, away);
      // Fully gone before the switch to the other side.
      clear = Math.min(clear, (1 - smooth(0.55, 0.95, away)) * smooth(0.02, 0.15, Math.abs(center)));
    }
    const dist = mix(1.8, 1.3, smooth(0.08, 0.4, f));
    c = { at: [x, y], pivot, len: shown, pitch, roll, lean, dist, bloom: mix(4, 3, smooth(0.3, 0.38, f)) * Math.min(1, 0.32 / shown), opened, gain: mix(1, 0.6, st.dock?.amount ?? 0), scrim: 0.85 * smooth(0.04, 0.1, f), wake: [laneX - laneW * 0.7, limbY + 0.08], alpha: clear };
    // Behind a full-width section the planet shows across the whole screen.
    const wide = 1 - clear;
    b.shade = [edge, 0.85 * smooth(0.03, 0.1, f) * (1 - 0.7 * end) * (1 - wide)];
  } else {
    c = narrowCraft(f, st, g, { at: start, pivot, len: size, pitch: 0, roll, lean, bloom: 2, opened, scrim: 0.7 }, limbY, time);
    const shade = 0.85 * smooth(0.5, 1.0, st.scroll) * (1 - 0.45 * smooth(0.74, 0.78, f) * (1 - smooth(0.82, 0.87, f)));
    b.window = g ? windowFor(g, shade) : [5, 6, shade];
    // The shallow band along the bottom shows faintly between the open stretches, dim enough for text to cross it.
    if (f > 0.45) {
      b.lift = [BAND + 0.13, 0.4 * smooth(0.45, 0.48, f)];
      if (c) c = { ...c, alpha: (c.alpha ?? 1) * mix(1, mix(0.4, 1, clearance(g, c.at[1], 0.06)), smooth(0.45, 0.48, f)) };
    }
    if (st.stacked) b.lowShade = [ground - 0.01, 0.8 * (1 - smooth(0.2, 0.6, st.scroll))];
    // Clouds stay in the open sky between the hero and the intro.
    const veil = 1 - smooth(0.45, 0.8, st.scroll);
    for (const d of front) d.alpha = (d.alpha ?? 1) * veil;
  }

  // The launch site stays planted on the horizon.
  let firelight: Vec4 | undefined, flame: Vec2 | undefined;
  if (gone < 1 && c) {
    const nozzle = along(c.at, c.pitch, -c.pivot * c.len);
    flame = along(nozzle, c.pitch, -c.len * 0.3);
    b.fire = [nozzle[0], nozzle[1], thrustOn * air * (1 - openness(f))];
    firelight = launchSite(out, front, {
      pad: [padX, limbY], size, age, time, thrust: thrustOn, nozzle, pitch: c.pitch,
      trail: smooth(RELEASE + 0.3, RELEASE + 2.5, age) * (1 - smooth(0.6, 1, gone)), glint: st.stacked ? 0.3 : 1, away: gone, glows, low,
    });
  }
  if (c) craft(out, bodies, c, f, thrust, lightAt(f), time, gone < 1 ? limbY : -9);
  // Sunlight wraps around the hull as it passes in front of the disc.
  if (c && dawn && rise > 0) {
    const near = 1 - smooth(0.02, c.len * 0.25, Math.hypot(c.at[0] - sun[0], c.at[1] - sun[1]));
    front.push(glow(sun, 0.16, [1, 0.75, 0.5], 0.35 * rise * near), glow(sun, [0.5, 0.012], FIRE, 0.3 * rise * near));
  }
  return { time, backdrop: b, sprites: out, bodies, front, firelight, flame, ambient: SMOKE_AMBIENT };
}

const mid = (g: Gap) => (g.top + g.bottom) / 2;
const nearest = (gaps: Gap[]) => gaps.reduce<Gap | null>((best, g) => (!best || Math.abs(mid(g)) < Math.abs(mid(best)) ? g : best), null);

/** 0..1 how far a point at height `y` lies inside an open stretch, clear of the text around it. */
function clearance(g: Gap | null, y: number, r: number) {
  if (!g) return 0;
  const [low, high] = windowFor(g, 0);
  return smooth(-r, r, Math.min(y - low, high - y));
}

/** Top of a pinned stage on screen. */
const stageTop = (g: Gap) => Math.min(g.top, Math.max(0.5, g.bottom + 1));
/** 0 when a pinned stage locks, 1 when it lets go. */
const held = (g: Gap) => (g.top - 0.5) / Math.max(0.01, g.top - g.bottom - 1);

function windowFor(g: Gap, shade: number): Vec3 {
  if (g.pinned) return [g.bottom, stageTop(g) - g.caption - 0.01, shade];
  return [g.at > 0.95 ? -5 : g.bottom, g.top, shade];
}

function narrowCraft(f: number, st: Stage, g: Gap | null, c: Craft, limb: number, time: number): Craft | null {
  const half = st.aspect / 2;
  // Liftoff: the camera follows for half a screen, then lets the rocket go.
  if (f < 0.2) {
    const s = st.scroll;
    const hold = Math.min(c.at[1] + s * 0.25, 0.22);
    const release = Math.max(0, s - 0.45);
    const y = Math.max(c.at[1], hold) + release * release * 3 + release * 0.3;
    if (y > 1.2) return null;
    return { ...c, at: [c.at[0] - s * 0.05, y], pitch: s * 0.15, pivot: 0.5, scrim: 0 };
  }
  const open = g ? openCraft(f, st, g, c, limb, time) : null;
  if (f < PHASES.separation + 0.05) return open?.craft ?? null;

  // Between open stretches the ship travels along the shallow band at the foot of the screen.
  // It drifts right. Midway through the full-screen moment its place in the band moves left, ready for the finale.
  const drift = f < 0.7 ? mix(-0.5, 0.1, clamp((f - 0.47) / 0.22)) : mix(-0.75, -0.6, clamp((f - 0.7) / 0.18));
  const band: Craft = {
    ...c, at: [half * drift, BAND + 0.04 + Math.sin(time * 0.6) * 0.004],
    pivot: SHIP_MID, len: clamp(st.aspect * 0.42, 0.18, 0.26), pitch: 1.5, scrim: 0, gain: 0.5,
    alpha: smooth(0.47, 0.5, f),
  };
  if (!open) return band;
  const { craft: o, weight } = open;
  if (weight >= 1) return o;
  if (weight <= 0) return band;
  return {
    ...o, at: [mix(band.at[0], o.at[0], weight), mix(band.at[1], o.at[1], weight)],
    len: mix(band.len, o.len, weight), pitch: mix(band.pitch, o.pitch, weight), gain: mix(0.8, o.gain ?? 1, weight),
  };
}

/** The craft inside an open stretch, and how fully it has left the band to be there. */
function openCraft(f: number, st: Stage, g: Gap, c: Craft, limb: number, time: number): { craft: Craft; weight: number } | null {
  const half = st.aspect / 2;
  if (g.pinned) {
    // In from the left edge above the limb, across the open stage, and down into the band as it unpins.
    const t = clamp((held(g) + 0.25) / 1.55);
    if (t <= 0) return null;
    const top = stageTop(g) - g.caption, floor = Math.max(stageTop(g) - 1, limb);
    const room = top - floor;
    const len = clamp(Math.min(st.aspect * 0.48, room * 0.45), 0.12, 0.26);
    const reach = half + len * 0.6;
    // Arrive quickly and linger near center for the bloom and separation.
    const e = track([[0, 0], [0.21, 0.48], [0.55, 0.53], [0.78, 0.6], [1, 0.66]], t);
    const x = mix(-reach, reach, e);
    const y0 = floor + room * 0.45, y1 = floor + room * 0.75;
    const y = mix(y0, y1, 1 - (1 - e) * (1 - e));
    const pitch = Math.min(1.2, Math.atan2(reach * 2, (y1 - y0) * 3 * (1 - e) + 0.25));
    const opened = smooth(0.1, 0.25, t) * (1 - smooth(PHASES.separation - 0.03, PHASES.separation - 0.005, f));
    return { craft: { ...c, at: [x, y], len, pitch, opened, bloom: clamp((y - floor) / len * 1.1, 0.8, 1.8), scrim: 0.6, gain: 0.75 }, weight: 1 - smooth(0.8, 1, t) };
  }

  const h = g.top - g.bottom;
  const len = clamp(Math.min(h * 1.3, st.aspect * 0.85), 0.22, 0.45);
  if (g.at > 0.95) {
    // Arrival: rise out of the band, cross the rising sun, and settle above the limb.
    const big = Math.min(len * 1.4, Math.max(len, (g.top - limb) * 2.2));
    const rest = Math.min(Math.max(limb + big * 0.3, g.bottom + 0.1), g.top - big * 0.16);
    const k = clamp((f - 0.9) / 0.1);
    const sunX = -half * 0.2;
    const x = track([[0, -half * 0.7], [0.55, sunX], [1, half * 0.15]], k);
    const y = mix(limb + 0.01, rest, smooth(0.55, 1, k)) + Math.sin(time * 0.5) * 0.004;
    const weight = smooth(0.86, 0.92, f);
    return { craft: { ...c, at: [x, Math.min(y, Math.max(g.top - big * 0.16, BAND + 0.05))], pivot: SHIP_MID, len: big, pitch: 1.25, scrim: 0 }, weight };
  }
  // A full-screen moment: the ship climbs out of the band and sweeps across the open sky.
  const t = clamp((mid(g) + 0.6) / 1.2);
  const weight = smooth(0.05, 0.35, t) * (1 - smooth(0.65, 0.95, t));
  const big = Math.min(st.aspect * 1.5, h * 1.2, 0.9);
  const y = clamp(mid(g) * 0.5 + (t - 0.5) * 0.2, limb + 0.15, 0.25);
  return { craft: { ...c, at: [mix(-half * 0.35, half * 0.3, t), y], pivot: SHIP_MID, len: big, pitch: mix(1.0, 1.25, t), lean: 0.3, scrim: 0 }, weight };
}
