import { PHASES } from "../phases";
import { bloomAt, craft, openness, staged, thrustAt, type Craft } from "./craft";
import { FIRE, ignition, launchSite, RELEASE, SMOKE_AMBIENT } from "./launch";
import { clamp, mix, smooth, track, type Keys, type Vec2, type Vec3, type Vec4 } from "./math";
import { SHIP_MID } from "./mesh";
import { along, DECK_ASPECT, glow, LIGHT, mixLight } from "./parts";
import { type Backdrop, type Frame, type Sprite } from "./renderer";
import { backdrop, type Gap, type Input, type Stage } from "./shot";
import type { Body, Lighting } from "./vehicle";

const K = {
  // The camera follows the climb until the ground is gone, then the horizon returns and stays low under the text.
  limb: [[0, -0.22], [0.03, -0.27], [0.08, -0.55], [0.12, -0.88], [0.14, -0.88], [0.22, -0.42], [0.3, -0.38], [0.48, -0.38], [0.56, -0.42], [0.68, -0.44], [0.75, -0.3], [0.82, -0.3], [0.87, -0.3], [0.94, -0.24], [1, -0.21]],
  // Nearly flat through the bloom; curvature builds toward orbit.
  radius: [[0.15, 60], [0.3, 14], [0.48, 8], [0.7, 4.5], [1, 2.6]],
  pitch: [[0, 0], [0.03, 0.01], [0.12, 0.14], [0.2, 0.32], [0.3, 0.48], [0.42, 0.78], [0.55, 0.95], [0.75, 1.12], [0.9, 1.2], [1, 1.3]],
  height: [[0.1, 0.12], [0.16, 0.08], [0.22, 0.16], [0.3, 0.22], [0.36, 0.22], [0.42, 0.16], [0.47, 0.13], [0.55, -0.08], [0.7, 0.18], [0.8, 0.02], [0.9, 0.0]],
  drift: [[0.1, -0.05], [0.3, 0.1], [0.36, 0.12], [0.42, 0.06], [0.47, 0.08], [0.55, 0.0], [0.7, 0.15], [0.8, 0.05], [0.9, 0.05]],
  // The camera closes in through the clouds, for separation, and again for the finale.
  size: [[0, 1], [0.06, 1.05], [0.12, 1.6], [0.22, 1.6], [0.3, 1.05], [0.32, 1.1], [0.37, 1.45], [0.42, 1.9], [0.47, 1.85], [0.56, 1.6], [0.7, 1.7], [0.84, 2.0], [1, 3.5]],
  // Keeps the steel flank and the edge of the heat shield toward the camera.
  roll: [[0, 2.1], [0.1, 2.15], [0.3, 2.3], [0.45, 2.35], [0.6, 2.25], [0.75, 2.4], [0.88, 2.25], [1, 2.3]],
  lean: [[0, 0], [0.08, 0.05], [0.16, 0.3], [0.28, 0.12], [0.42, -0.2], [0.55, 0.15], [0.7, 0.25], [0.84, 0.1], [1, 0.3]],
  // Lighting of the Earth: afterglow, daylight, night, then sunrise.
  reach: [[0.2, 1.0], [0.3, 1.1], [0.55, 1.8], [0.68, 1.4], [0.76, 1.1], [0.88, 1.2], [1, 0.85]],
  depth: [[0.2, 0.12], [0.3, 0.16], [0.45, 0.3], [0.56, 0.9], [0.68, 0.8], [0.75, 0.1], [0.86, 0.1], [0.94, 0.18], [1, 0.16]],
  warm: [[0.2, 1], [0.35, 0.9], [0.56, 0.15], [0.68, 0.3], [0.75, 0.9], [1, 1]],
  sunAt: [[0.2, 0.3], [0.3, 0.15], [0.56, 0.5], [0.66, 0.2], [0.74, -0.6]],
  // Over land early on, drifting steadily out over open ocean for sunrise.
  pan: [[0.15, 0.6], [0.5, 0.15], [0.75, -0.35], [1, -0.75]],
} satisfies Record<string, Keys>;

/** Height of the limb in the shallow band that carries the flight on narrow screens. */
const BAND = -0.44;
const NARROW_LIMB: Keys = [[0, -0.22], [0.2, -0.5], [0.27, -0.42], [0.48, -0.42], [0.52, BAND], [0.75, BAND], [0.78, -0.3], [0.82, -0.25], [0.87, BAND], [0.92, -0.3], [1, -0.2]];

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

/**
 * The climb through cloud. A soft haze closes in, the camera breaks out over a sea of cloud,
 * and a nearer bank drops away beneath as the sea recedes. `t` runs 0..1.
 * Returns how much of the sky the sea covers.
 */
function decks(b: Backdrop, glows: Sprite[], t: number, aspect: number, focus: number, scrim: number, dim: number, low: boolean) {
  if (t <= 0 || t >= 1) return 0;
  const cover = smooth(0.12, 0.36, t) * (1 - smooth(0.66, 0.97, t));
  const h = Math.max(aspect * DECK_ASPECT, 0.75) * mix(1.2, 1.05, t), w = h / DECK_ASPECT;
  const slack = Math.max(0, (w - aspect) / 2);
  const horizon = track([[0, 0.2], [0.35, 0.0], [0.7, -0.12], [1, -0.3]], t);
  const travel = smooth(0.15, 1, t);
  const bank = track([[0.1, 0.45], [0.4, -0.12], [0.75, -0.5], [1, -0.7]], t);
  b.deck = { at: [horizon, w, h, cover], move: [clamp(focus - w * 0.3, -slack, slack), travel, bank, low ? 0 : 1 - smooth(0.7, 0.85, t)], dim };
  const haze = Math.sin(Math.PI * clamp(t / 0.4));
  if (haze > 0.01) glows.push({ ...glow([focus * 0.6, -0.1], [aspect * 2.2, 1.6], [0.75, 0.62, 0.62], 0.22 * haze), scrim });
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
  // The planet swells gently into the mid-page opening and eases back down.
  if (!st.lane && g && !g.pinned && g.at < 0.95) limbY = mix(limbY, -0.28, 1 - smooth(0.1, 1.0, Math.abs(mid(g))));
  // The Earth rises into the closing shot only beneath the footer text.
  if (!st.lane && f > 0.84) {
    const limit = Math.max(-0.6, Math.min(limbY, arrival ? arrival.top - 0.14 : BAND));
    limbY = mix(limbY, limit, smooth(0.84, 0.9, f));
  } else if (st.lane && f > 0.8) {
    const limit = Math.max(-0.56, Math.min(limbY, arrival ? arrival.top - 0.1 : -0.56));
    limbY = mix(limbY, limit, smooth(0.81, 0.86, f));
  }
  // How much of the lower screen a full-width section covers, until its last lines have passed.
  let behind = 0;
  if (st.lane) for (const w of st.blocks ?? []) behind = Math.max(behind, smooth(-0.6, -0.2, w.top) * (1 - smooth(-0.45, 0.1, w.bottom)));

  // The band is held back while text passes over it.
  const quiet = st.lane ? 0 : smooth(0.45, 0.48, f) * (1 - clearance(g, BAND + 0.1, 0.3));
  const air = 1 - smooth(0.07, 0.28, sky);
  const gone = st.lane ? smooth(0.03, 0.12, f) : follow;
  b.horizon = [st.lane ? Math.min(half * 0.25, st.contentRight) : 0, limbY, track(K.radius, sky)];
  b.air = [air, 1 + smooth(0.06, 0.27, sky) * 2.4, smooth(0.13, 0.22, sky) * earth * (1 - 0.45 * quiet) * (1 - 0.4 * behind * mix(0.4, 1, smooth(0.76, 0.81, f))), mix(3, 1, smooth(0.18, 0.6, f)) + (st.lane ? 0.5 : 1.5) * smooth(0.74, 0.8, f) * (1 - smooth(0.84, 0.98, f))];
  b.plate = fitDusk(half, ground, padX, time);

  // Sun and daylight. Daylight fades, then dawn gathers behind the highlights and opens into the finale.
  const end = smooth(0.84, 0.98, f);
  const dawn = f > 0.745;
  const laneW = Math.min(half - st.contentRight, 0.7);
  const laneX = st.contentRight + laneW * 0.5;
  const anchor = st.lane ? laneX - b.horizon[0] : 0;
  const sunS = dawn ? (st.lane ? half * 0.12 - b.horizon[0] : -half * 0.2) : anchor + track(K.sunAt, f) * (st.lane ? 1 : 0.6);
  const rise = smooth(st.lane ? 0.87 : 0.88, 0.95, f);
  const gather = st.lane ? 0.5 * smooth(0.75, 0.84, f) + 0.5 * smooth(0.83, 0.92, f) : 0.8 * smooth(0.75, 0.84, f) + 0.2 * smooth(0.86, 0.96, f);
  b.sunGain = (dawn ? gather : 1 - smooth(0.68, 0.74, f)) * (1 - 0.3 * quiet);
  b.sun = [sunS, mix(-0.02, 0.006, rise), track(K.reach, f), rise];
  b.light = [track(K.depth, f), track(K.warm, f), mix(mix(0.9, 1.1, smooth(0.3, 0.55, f)), 1.1, end), dawn ? 0.9 * rise : 0.5];
  const night = smooth(0.68, 0.78, f);
  b.globe = [track(K.pan, f) + Math.sin(time * 0.03) * 0.015, mix(0.8, 0.75, smooth(0.5, 1, f)), mix(1, 1.5, night) * (1 - 0.4 * rise) * (1 + 0.4 * behind * (1 - smooth(0.76, 0.81, f))), 0.15 * smooth(0.2, 0.4, f) * mix(0.6, 1.3, night) * (1 - 0.85 * rise) * (1 - 0.4 * behind * mix(0.4, 1, smooth(0.76, 0.81, f)))];
  // Cities come on cluster by cluster as the highlights pass.
  b.kindled = 3 * clamp((f - PHASES.cutoff + 0.02) / 0.1) * (1 - smooth(0.88, 0.95, f));
  b.shift = [f * 0.5, f * 0.6];
  const climb = st.lane ? (f - 0.05) / 0.24 : (st.scroll - 0.12) / 0.85;
  // On narrow screens the intro begins about 1.45 screens down the page.
  const cover = decks(b, glows, climb, st.aspect, st.lane ? laneX : 0, st.lane ? 0.9 : 0, st.lane ? -9 : st.scroll - 0.95, low);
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
    // Keep the nose inside the frame and below the header.
    const up = (1 - pivot) * len * Math.cos(track(K.pitch, f)) + len * 0.04;
    y = mix(y, Math.min(y, 0.4 - up), go);
    // Cross in front of the rising sun and settle just beyond it.
    const [sunX, sunY] = sun;
    const cross = clamp((f - 0.91) / 0.09);
    const ship = len * 0.43;
    // The closing shot keeps to the open band between the footer text above and any text below.
    const home = f > 0.78;
    const roof = (arrival?.top ?? -1) - 0.03, sill = Math.max(arrival?.bottom ?? -1, -0.5) + 0.03;
    // Sized to the part of the band already on screen, so the ship can return early.
    const fit = home && arrival ? Math.min(len, Math.max(0.3, (roof - sill) / 0.24)) : len;
    const hull = fit * 0.43;
    const restX = Math.min(sunX + hull * 0.3, half - hull * 0.65);
    const restY = Math.max(Math.min(sunY + hull * 0.44, (arrival?.top ?? 0.1) - hull * 0.22), sunY + 0.1);
    const settle = home ? 1 : end;
    x = mix(x, mix(sunX - (restX - sunX), restX, mix(cross, smooth(0, 1, cross), 0.5)), settle);
    // Level with the disc through the middle of the crossing, then climbing away.
    y = mix(y, mix(sunY + 0.005, restY, smooth(0.5, 1, cross)) - 0.02 * (1 - smooth(0, 0.5, cross)), settle) + Math.sin(time * 0.5) * 0.004 * smooth(0.75, 0.9, f);
    let shown = home ? fit : len, pitch = track(K.pitch, f), edge = mix(st.contentRight, Math.min(st.contentRight, x - ship * 0.9), end);
    if (st.dock) {
      // Swing into the opening beside the current role.
      const { at, width, left, amount } = st.dock;
      x = mix(x, at[0] + width * 0.12, amount);
      y = mix(y, at[1], amount) - Math.sin(amount * Math.PI) * 0.06;
      shown = mix(len, width * 1.15, amount);
      pitch = mix(pitch, 1.05, amount);
      edge = mix(edge, left, amount);
    }
    // Stand back and throttle down while a past role holds the stage.
    const aside = smooth(0, 1, st.aside ?? 0);
    if (aside > 0) {
      x = mix(x, half - Math.min(laneW * 0.3, 0.16), aside);
      y = mix(y, 0.08, aside);
      shown *= mix(1, 0.6, aside);
    }
    // Give way to a section that spans the corridor: ride ahead of it, recede into the distance, and return beneath it.
    const reach = ship * 0.45;
    let clear = 1, far = 0;
    if (home) {
      // Return from the distance inside that band once enough of it is on screen.
      pitch = Math.max(pitch, 1.15);
      const tall = hull * (Math.cos(pitch) * 0.5 + 0.1);
      const room = roof - sill - tall * 2;
      // Arrive in open sky, then drop to meet the sun.
      y = mix(Math.max(y, sill + 0.2), y, smooth(0.9, 0.94, f));
      y = room > 0 ? clamp(y, sill + tall, roof - tall) : (roof + sill) / 2;
      const seen = smooth(0.07, 0.17, roof - sill);
      far = 1 - seen;
      clear = seen;
    }
    for (const wide of home ? [] : st.blocks ?? []) {
      const center = (wide.top + wide.bottom) / 2 - y, above = center < 0;
      const away = smooth(-0.2, 0.25, above ? wide.top - (y - reach) : y + reach - wide.bottom);
      if (away <= 0) continue;
      y = above ? Math.max(y, Math.min(wide.top + reach, 0.32)) : Math.min(y, Math.max(wide.bottom - reach, -0.36));
      x = mix(x, half - ship * 0.35, away);
      pitch = mix(pitch, 1.3, away);
      far = Math.max(far, away);
      // Fully gone before the switch to the other side.
      clear = Math.min(clear, (1 - smooth(0.3, 0.85, away)) * smooth(0.02, 0.15, Math.abs(center)));
    }
    // Gone before the switch to the closing shot.
    if (!home) clear *= 1 - smooth(0.74, 0.775, f);
    shown *= mix(1, 0.3, far);
    const dist = mix(1.8, 1.3, smooth(0.08, 0.4, f));
    const gain = mix(1, 0.6, st.dock?.amount ?? 0) * mix(1, 0.3, aside);
    c = { at: [x, y], pivot, len: shown, pitch, roll, lean, dist, bloom: mix(4, 3, smooth(0.3, 0.38, f)) * Math.min(1, 0.32 / shown), opened, gain, plume: mix(1, 0.45, aside), scrim: 0.85 * smooth(0.04, 0.1, f), wake: [laneX - laneW * 0.7, limbY + 0.08], alpha: clear * mix(1, 0.55, aside) };
    // Behind a full-width section the planet shows across the whole screen.
    // The planet stays lit on the way into the closing shot.
    const wide = home ? Math.max(behind, 1 - smooth(0.9, 0.97, f)) : Math.max(1 - clear, behind);
    b.shade = [edge, 0.85 * smooth(0.03, 0.1, f) * (1 - 0.7 * end) * (1 - wide)];
  } else {
    c = narrowCraft(f, st, g, { at: start, pivot, len: size, pitch: 0, roll, lean, bloom: 2, opened, scrim: 0.7 }, limbY, time);
    const shade = 0.85 * smooth(0.4, 0.9, st.scroll) * (1 - 0.45 * smooth(0.74, 0.78, f) * (1 - smooth(0.82, 0.87, f)));
    b.window = g ? windowFor(g, shade) : [5, 6, shade];
    // The limb lingers faintly along the bottom between open stretches, dim enough for text to cross it.
    if (f > 0.45) {
      b.lift = [BAND + 0.13, 0.4 * smooth(0.45, 0.48, f)];
      if (c) c = { ...c, alpha: (c.alpha ?? 1) * mix(1, clearance(g, c.at[1], 0.1), smooth(0.45, 0.48, f)) };
    }
    if (st.stacked) b.lowShade = [ground - 0.01, 0.8 * (1 - smooth(0.2, 0.6, st.scroll))];
  }

  // The launch site stays planted on the horizon.
  let firelight: Vec4 | undefined, flame: Vec2 | undefined;
  // The launch site clears before the cloud sea closes over it.
  const site = 1 - smooth(0.02, 0.2, climb);
  if (gone < 1 && c && site > 0) {
    const nozzle = along(c.at, c.pitch, -c.pivot * c.len);
    flame = along(nozzle, c.pitch, -c.len * 0.3);
    b.fire = [nozzle[0], nozzle[1], thrustOn * air * (1 - openness(f))];
    const siteGlows: Sprite[] = [];
    firelight = launchSite(out, front, {
      pad: [padX, limbY], size, age, time, thrust: thrustOn, nozzle, pitch: c.pitch,
      trail: smooth(RELEASE + 0.3, RELEASE + 2.5, age) * (1 - smooth(0.6, 1, gone)), glint: st.stacked ? 0.3 : 1, away: gone, glows: siteGlows, low,
    });
    if (site < 1) for (const list of [out, front, siteGlows]) for (let i = 0; i < list.length; i++) list[i] = { ...list[i], alpha: (list[i].alpha ?? 1) * site };
    glows.push(...siteGlows);
  }
  if (c) craft(out, bodies, c, f, thrust, lightAt(f), time, gone < 1 && site > 0.5 ? limbY : -9);
  // Sunlight wraps around the hull as it passes in front of the disc.
  if (c && dawn && rise > 0) {
    const near = 1 - smooth(0.02, c.len * 0.25, Math.hypot(c.at[0] - sun[0], c.at[1] - sun[1]));
    front.push(glow(sun, 0.16, [1, 0.75, 0.5], 0.35 * rise * near), glow(sun, [0.5, 0.012], FIRE, 0.3 * rise * near));
    // The same haze that veils the horizon lies over the hull.
    front.push(glow([mix(sun[0], c.at[0], 0.5), mix(sun[1], c.at[1], 0.4)], c.len * 0.45, [1, 0.62, 0.38], 0.12 * rise));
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
  if (!g) return null;

  if (g.pinned) {
    // In from the left edge above the limb, across the open stage, and out to the right as it unpins.
    const t = clamp((held(g) + 0.25) / 1.55);
    if (t <= 0 || t >= 1) return null;
    const top = stageTop(g) - g.caption, floor = Math.max(stageTop(g) - 1, limb);
    const room = top - floor;
    const len = clamp(Math.min(st.aspect * 0.48, room * 0.45), 0.12, 0.26);
    const reach = half + len * 0.6;
    // Arrive quickly and linger near center for the bloom and separation.
    const e = track([[0, 0], [0.21, 0.48], [0.55, 0.53], [0.78, 0.6], [1, 1]], t);
    const x = mix(-reach, reach, e);
    const y0 = floor + room * 0.45, y1 = floor + room * 0.75;
    const y = mix(y0, y1, 1 - (1 - e) * (1 - e));
    const pitch = Math.min(1.2, Math.atan2(reach * 2, (y1 - y0) * 3 * (1 - e) + 0.25));
    const opened = smooth(0.1, 0.25, t) * (1 - smooth(PHASES.separation - 0.03, PHASES.separation - 0.005, f));
    return { ...c, at: [x, y], len, pitch, opened, bloom: clamp((y - floor) / len * 1.1, 0.8, 1.8), scrim: 0.6, gain: 0.75 };
  }

  const h = g.top - g.bottom;
  const len = clamp(Math.min(h * 1.3, st.aspect * 0.85), 0.22, 0.45);
  const reach = half + len * 0.28;
  if (g.at > 0.95) {
    // Arrival: glide in from the left across the rising sun and settle above the limb.
    const big = Math.min(len * 1.4, Math.max(len, (g.top - limb) * 2.2), Math.max(0.15, h * 2.5));
    const rest = Math.min(Math.max(limb + big * 0.36, g.bottom + 0.1), g.top - big * 0.2);
    const k = clamp((f - 0.9) / 0.1);
    const x = track([[0, -reach], [0.55, -half * 0.2], [1, half * 0.1]], k);
    const y = mix(limb + 0.01, rest, smooth(0.55, 1, k)) + Math.sin(time * 0.5) * 0.004;
    return k > 0 ? { ...c, at: [x, Math.min(Math.max(y, g.bottom + big * 0.13), g.top - big * 0.14)], pivot: SHIP_MID, len: big, pitch: 1.3, scrim: 0 } : null;
  }
  // A full-screen moment: the ship sweeps across the open sky and carries on out to the right.
  const t = (mid(g) + 0.65) / 1.3;
  if (t <= 0 || t >= 1) return null;
  const big = Math.min(st.aspect * 1.1, h * 1.2, 0.55);
  const span = half + big * 0.3;
  // Linger near the middle.
  const e = 0.5 + 2 * Math.pow(t - 0.5, 3) + (t - 0.5) * 0.5;
  const y = clamp(mid(g) * 0.5, -0.2, 0.15) + (t - 0.5) * 0.15;
  return { ...c, at: [mix(-span, span, e), y], pivot: SHIP_MID, len: big, pitch: 1.15, lean: 0.3, scrim: 0 };
}
