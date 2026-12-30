import { PHASES, type ShotName } from "../phases";
import { clamp, easeOut, limbAt, mix, mix3, norm, orient, placeEarth, smooth, spinMatrix, sunAt, track, type Keys } from "./math";
import type { Body, Frame, Vec2, Vec3 } from "./renderer";

/** An empty band in the page where the vehicle may appear on narrow screens. Screen units. */
export type Gap = { top: number; bottom: number };

/** Page geometry in screen units (viewport heights, origin at center, y up). */
export type Stage = {
  aspect: number;
  contentLeft: number;
  contentRight: number;
  /** Free corridor right of the content. */
  lane: boolean;
  /** Hero copy sits below the launch. */
  stacked: boolean;
  /** Right edge and vertical center of the hero copy, or its top when stacked. */
  heroRight: number;
  heroTop: number;
  heroBottom: number;
  /** Open bands currently near the viewport. */
  gaps: Gap[];
  /** 0..1 how much page content covers the middle of the screen. */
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
};

const SPLIT = 0.58;
const SHIP_MID = (1 + SPLIT) / 2;
const HIDDEN: Body = { origin: [0, 0, 0], rotation: orient(0, 0, 0), scale: 1, part: 0, opacity: 0, nozzle: 0, screenLength: 0 };

function body(center: Vec3, pivot: number, scale: number, rotation: number[], part: Body["part"], opacity = 1, screenLength = scale): Body {
  const ax = rotation[3], ay = rotation[4], az = rotation[5];
  const o = pivot * scale;
  return {
    origin: [center[0] - ax * o, center[1] - ay * o, center[2] - az * o],
    rotation, scale, part, opacity, nozzle: part === 1 ? SPLIT - 0.02 : 0, screenLength,
  };
}

const blank = (time: number): Frame => ({
  time, ground: -2, low: 0, climb: 0, glowX: 0.4,
  pad: [0, -2, 1, 0], towerSize: 0.2, grow: 1, trail: 1,
  rocket: [0, 5, 0, 0.2], body: HIDDEN, booster: HIDDEN, perspective: 0,
  thrust: 0, vacuum: 1, plumeBloom: 0, puff: [0, 0, 0, 0], dust: 0, parallax: [0, 0],
  key: norm([0.6, 0.5, 0.3]), keyColor: [1, 1, 1], fillColor: [0.05, 0.07, 0.12],
  rim: norm([0.8, 0, -0.3]), rimColor: [0, 0, 0],
  earth: placeEarth(-0.3, 0.25), spin: spinMatrix(0, 0), sun: norm([0.3, 0, -1]), sunDisc: [0, 0, 1],
  space: 1, atmosphere: 1, galaxy: 0.6, starShift: [0, 0], exposure: 1, scrim: [0, 1, 0, 0],
});

const K = {
  drop: [[0, 0], [0.14, 0.06], [0.3, 0.1], [0.6, 0.12], [1, 0.13]],
  altitude: [[0.1, 0.02], [0.3, 0.07], [0.6, 0.14], [1, 0.26]],
  pitch: [[0, 0], [0.04, 0.02], [0.14, 0.12], [0.3, 0.3], [0.46, 0.5], [0.72, 0.85], [0.88, 1.05], [1, 1.4]],
  height: [[0.14, 0.14], [0.3, 0.16], [0.46, 0.12], [0.72, 0.1], [1, 0.02]],
  size: [[0, 1], [0.14, 0.9], [0.3, 0.7], [0.46, 0.95], [0.72, 1.05], [1, 1.1]],
  drift: [[0.14, -0.1], [0.3, 0.05], [0.6, -0.05], [0.86, 0.1], [1, 0]],
} satisfies Record<string, Keys>;

/** Height gained after ignition, in vehicle lengths. Accelerates, then settles into a slow climb. */
export function liftoff(age: number) {
  const t = Math.max(0, age - 0.5);
  const burst = 1.25 * (1 - Math.exp(-Math.pow(t / 2.6, 1.7)));
  return 0.09 + burst + 0.12 * (1 - Math.exp(-t / 40));
}

function flight({ progress: f, time, age }: Input, st: Stage): Frame {
  const fr = blank(time);
  const half = st.aspect / 2;
  const toU = (x: number) => x / st.aspect + 0.5;

  // Framing of the opening shot.
  let size: number, ground: number, padX: number;
  if (st.stacked) {
    ground = clamp(st.heroTop + 0.07, -0.3, 0.12);
    const room = 0.5 - 0.1 - ground;
    size = clamp(room / 2.75, 0.09, 0.2);
    padX = Math.min(half * 0.25, 0.12);
  } else {
    size = clamp((half - st.heroRight) * 0.42, 0.14, 0.22);
    ground = -0.22;
    padX = Math.min(st.heroRight + (half - st.heroRight) * 0.58, half - size * 1.5);
  }
  const S = size / 0.2;
  const ignition = smooth(0, 0.5, age);
  const lift = liftoff(age) * size;

  // The horizon only ever descends.
  const limb = st.stacked ? mix(ground, -0.34, smooth(0, 0.3, f)) - 0.02 * f : ground - track(K.drop, f);
  fr.ground = limb;
  fr.climb = f * 1.5;
  fr.low = 1 - smooth(0.12, 0.27, f);
  fr.space = smooth(0.1, 0.2, f);
  fr.glowX = padX + 0.3 * S;

  // Vehicle path.
  const startX = padX, startY = ground + lift + size / 2;
  let len = size * track(K.size, f);
  let pitch = track(K.pitch, f);
  let x: number, y: number, vis = 1;
  const go = smooth(0, 0.16, f);

  if (st.lane) {
    const laneW = half - st.contentRight;
    const laneX = st.contentRight + laneW * 0.5;
    len = mix(size, Math.min(size * track(K.size, f), laneW * (f > PHASES.separation ? 1.5 : 0.85)), go);
    const end = smooth(0.88, 1, f);
    x = mix(startX, laneX + track(K.drift, f) * laneW, go);
    y = mix(startY, track(K.height, f), go);
    x = mix(x, Math.min(laneX, half * 0.55), end);
    y = mix(y, limb + 0.2, end);
  } else {
    // Ride inside whichever open gap is on screen.
    const gap = st.gaps.reduce<Gap | null>((best, g) => {
      const c = Math.abs((g.top + g.bottom) / 2);
      return !best || c < Math.abs((best.top + best.bottom) / 2) ? g : best;
    }, null);
    x = startX;
    y = startY + f * 6;
    vis = 1 - smooth(0.45, 0.7, y);
    if (gap && f > 0.08) {
      const h = gap.top - gap.bottom;
      const c = (gap.top + gap.bottom) / 2;
      const inView = 1 - smooth(0.35, 0.6, Math.abs(c));
      len = clamp(h * 0.55, 0.08, 0.2) * (f > PHASES.separation ? 1.7 : 1);
      pitch = Math.max(pitch, 0.9);
      x = mix(-half * 0.35, half * 0.4, smooth(-0.5, 0.5, c));
      y = c + h * 0.08;
      if (f > 0.9) y = Math.max(c, limb + 0.12);
      vis = inView;
    }
  }
  const float = smooth(0.7, 0.9, f);
  y += Math.sin(time * 0.5) * 0.004 * float;

  // Staging.
  const sep = clamp((f - PHASES.separation) / 0.1);
  const staged = f >= PHASES.separation;
  const roll = 1.25 + f * 0.8;
  const rot = orient(pitch, 0.08 * go, roll);
  const ax = Math.sin(pitch), ay = Math.cos(pitch);
  // Shift the pivot from the stack's middle to the ship's middle after separation.
  const pivot = mix(0.5, SHIP_MID, smooth(0, 1, sep));
  fr.body = body([x, y, 0], pivot, len, rot, staged ? 1 : 0, vis);
  if (staged && sep < 1) {
    const back = (pivot - SPLIT / 2) * len + sep * sep * len * 1.6 + sep * 0.02;
    const side = sep * len * 0.25;
    fr.booster = body([x - ax * back + ay * side, y - ay * back - ax * side, 0], SPLIT / 2, len,
      orient(pitch + sep * 1.1, 0.1, roll), 2, vis * (1 - smooth(0.55, 1, sep)));
  }
  const noz = (pivot - fr.body.nozzle) * len;
  fr.rocket = [x - ax * noz, y - ay * noz, pitch, len];

  const meco = smooth(PHASES.separation - 0.025, PHASES.separation - 0.005, f) * (1 - smooth(PHASES.separation + 0.015, PHASES.separation + 0.04, f));
  fr.thrust = ignition * (1 - meco) * (1 - smooth(PHASES.cutoff - 0.03, PHASES.cutoff + 0.02, f));
  fr.vacuum = smooth(0.12, 0.26, f);
  fr.plumeBloom = smooth(0.18, 0.3, f) * (1 - smooth(0.38, 0.46, f));

  fr.pad = [padX, limb, S, 1 - smooth(0.1, 0.22, f)];
  fr.towerSize = size;
  fr.grow = easeOut(age / 5);
  fr.trail = smooth(0.6, 2.5, age);

  // Orbit.
  const end = smooth(0.84, 1, f);
  fr.earth = placeEarth(limb, track(K.altitude, f));
  fr.spin = spinMatrix(1.6 + f * 1.1 + time * 0.0015, -1.15, 0.25);
  const sunX = (st.stacked ? 0.3 : 0.42) * half;
  fr.sunDisc = sunAt(sunX, limbAt(fr.earth, sunX) + mix(-0.06, 0.007, end));
  fr.sun = norm(mix3([0.95, 0.2, -0.6], [0.85, 0.25, -0.55], end));
  fr.starShift = [f * 0.06, f * 0.25];

  const space = smooth(0.12, 0.3, f);
  fr.key = norm(mix3([-0.7, 0.3, 0.5], [0.75, 0.55, 0.25], space));
  fr.keyColor = mix3([0.32, 0.34, 0.45], [1.5, 1.4, 1.3], space);
  fr.fillColor = mix3([0.05, 0.065, 0.11], [0.05, 0.07, 0.12], space);
  fr.rim = norm(mix3([1, -0.1, -0.2], [0.2, -1, -0.2], space));
  fr.rimColor = mix3([0.9, 0.45, 0.25], [0.15, 0.3, 0.6], space);

  const calm = st.covered;
  fr.scrim = st.lane ? [-1, toU(st.contentRight), 0.6 * calm, 0] : [-1, 2, 0.65 * calm, 0];
  if (!st.lane && st.stacked) fr.scrim[3] = 0.55 * (1 - smooth(0, 0.08, f));
  fr.exposure = mix(1, st.lane ? 0.85 : 0.8, calm);
  return fr;
}

function night({ progress: f, time, age }: Input, st: Stage): Frame {
  const fr = blank(time);
  const half = st.aspect / 2;
  const rise = easeOut(age / 3);
  const dawn = smooth(0.55, 1, f);
  const limb = mix(st.stacked ? -0.3 : -0.24, -0.4, smooth(0, 0.3, f)) + dawn * 0.12 - (1 - rise) * 0.06;
  fr.earth = placeEarth(limb, 0.2);
  fr.spin = spinMatrix(-1.9 + f * 0.6 + time * 0.0015, -1.2, -0.2);
  const sunX = (st.stacked ? 0.2 : 0.5) * half * (1 - dawn);
  fr.sunDisc = sunAt(sunX, limbAt(fr.earth, sunX) + mix(-0.02, 0.006, dawn));
  fr.sun = norm([mix(0.6, 0.1, dawn), mix(0.0, 0.22, dawn), -1]);
  fr.starShift = [0.7, 0.3 + f * 0.2];
  fr.galaxy = 0.9;
  fr.exposure = mix(1.1, 0.55, st.covered);
  fr.scrim = [-1, 2, 0.5 * st.covered, 0];
  return fr;
}

function lost({ time, age, pointer, homeward, depart }: Input, st: Stage): Frame {
  const fr = blank(time);
  const half = st.aspect / 2;
  const F = 1.6;
  // Earth, small and far away in the lower left.
  const ex = st.stacked ? -half * 0.6 : -half * 0.15, ey = st.stacked ? 0.02 : -0.3;
  const dist = 60;
  fr.earth = [(ex / F) * dist, (ey / F) * dist, -dist, 1];
  fr.spin = spinMatrix(1 + time * 0.01, 0.3);
  fr.sun = norm([-0.7, 0.5, -0.45]);
  fr.atmosphere = 6;
  fr.galaxy = 1.8;
  fr.starShift = [1.3 + time * 0.0015 + pointer[0] * 0.004, 0.6 + pointer[1] * 0.003];
  fr.dust = 1;
  fr.parallax = pointer;

  const screen = st.stacked ? Math.min(0.3, st.aspect * 0.55) : 0.46;
  const z = -3;
  const scale = ((screen / (1 - SPLIT)) * -z) / F;
  let cx = (st.stacked ? 0.02 : half * 0.4) + Math.sin(time * 0.09) * 0.015;
  let cy = (st.stacked ? 0.2 : 0.02) + Math.sin(time * 0.07 + 1) * 0.012;
  const tumble = 0.9 + time * 0.08;
  const home = Math.atan2(ex - cx, ey - cy);
  // Turn the short way round.
  const delta = Math.atan2(Math.sin(home - tumble), Math.cos(home - tumble));
  const pitch = tumble + delta * homeward;
  const lean = mix(0.55 + Math.sin(time * 0.11) * 0.3, 0.35, homeward);
  const roll = 0.8 + time * 0.1;
  const push = depart * depart * 0.12;
  cx += Math.sin(pitch) * push;
  cy += Math.cos(pitch) * push;
  fr.perspective = F;
  fr.body = body([(cx / F) * -z, (cy / F) * -z, z], SHIP_MID, scale, orient(pitch, lean, roll), 1, 1, screen * 2.4);
  fr.thrust = depart;
  fr.key = norm([-0.75, 0.6, 0.25]);
  fr.keyColor = [2.2, 2.05, 1.9];
  fr.fillColor = [0.018, 0.024, 0.04];
  fr.rim = norm([0.6, -0.6, -0.4]);
  fr.rimColor = [0.06, 0.1, 0.2];
  const burst = Math.sin(Math.PI * clamp(homeward)) ;
  const idle = (time % 11) / 11;
  fr.puff = [burst, burst, smooth(0.5, 0.55, idle) * (1 - smooth(0.6, 0.75, idle)) * 0.6 * (1 - homeward), Math.pow(Math.max(0, Math.sin(time * 1.6)), 12)];
  fr.exposure = mix(0.5, 1, easeOut(age / 1.5));
  return fr;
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
