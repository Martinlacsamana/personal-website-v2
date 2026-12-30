import { clamp, easeOut, mix, random, smooth, type Vec2, type Vec3 } from "./math";
import { RADIUS, SHIP_MID, SPLIT } from "./mesh";
import { along, gas, glow, jet, onBody } from "./parts";
import type { Frame, Sprite } from "./renderer";
import { backdrop, type Input, type Stage } from "./shot";
import type { Body, Lighting } from "./vehicle";

/** One sun, off the upper left, lights both the ship and the far-off Earth. */
const SUN: Vec3 = [-0.6, 0.75, 0.35];
const LIGHT: Lighting = {
  key: SUN, keyCol: [2.4, 2.3, 2.2], rim: [0.8, -0.4, -0.45], rimCol: [0.18, 0.24, 0.38],
  sky: [0.05, 0.055, 0.07], ground: [0.012, 0.014, 0.02], band: [0.7, 0.66, 0.64], under: [0, 0, 0], frost: 0,
};

const rand = random(21);
const ICE = Array.from({ length: 24 }, (_, i) => [((i % 6) + rand()) / 6, (Math.floor(i / 6) + rand()) / 4, rand(), rand()]);

export function lost({ time, age, pointer, spin, homeward, depart }: Input, st: Stage): Frame {
  const b = backdrop();
  const half = st.aspect / 2;
  const out: Sprite[] = [], front: Sprite[] = [];

  // Departure: turn, ignite, then fall away toward Earth while the camera follows.
  const turn = Math.max(homeward, smooth(0, 0.3, depart));
  const burn = smooth(0.25, 0.4, depart);
  const go = clamp((depart - 0.35) / 0.65);
  const arrive = smooth(0.6, 1, depart);

  b.horizon = [0, -50, 2];
  b.air = [0, 1, 0, 1];
  b.globe = [0, 1, 1, 0.3];
  b.shade = st.stacked ? [0, 0] : [st.heroRight, 0.6];
  if (st.stacked) b.lowShade = [st.heroTop + 0.04, 0.85];
  b.shift = [-0.3 + time * 0.003 + pointer[0] * 0.015, 0.2 + pointer[1] * 0.015];
  b.stars = [1, 0];
  b.exposure = mix(0.3, 1, easeOut(age / 1.8));
  b.glare = [-half - 0.1, 0.6, 1.3, 0.8];

  // The ship, close enough to be cropped by the frame. On narrow screens Earth stays outside the circle it sweeps.
  const room = 0.45 - st.heroTop;
  const shipLen = st.stacked ? Math.min(room * 0.68, st.aspect * 0.85) : Math.min(0.88, half * 1.05);
  const rest: Vec2 = st.stacked ? [half * 0.3, st.heroTop + shipLen * 0.58] : [Math.max(half * 0.42, st.heroRight + 0.3), -0.02];

  // Earth waits far across the frame.
  const home: Vec2 = st.stacked ? [-half * 0.6, 0.36] : [-half * 0.62, 0.27];
  const earth: Vec2 = [mix(home[0], 0, arrive * 0.6) + pointer[0] * 0.006, mix(home[1], 0, arrive * 0.6) + pointer[1] * 0.006];
  const earthSize = 0.09 * (1 + arrive * arrive * 1.5);
  out.push(glow(earth, earthSize * 2.2, [0.3, 0.5, 1], 0.2 + arrive * 0.3));
  out.push({ tex: "far-earth", at: earth, size: [earthSize, earthSize] });
  if (arrive > 0) {
    // Dusk gathers around Earth and carries into the launch.
    front.push(glow([earth[0], earth[1] - 0.1 * arrive], [0.6 + arrive * 2.4, 0.2 + arrive * 0.7], [1, 0.5, 0.22], arrive * arrive * 0.3));
    front.push(glow(earth, 0.2 + arrive * 1.5, [0.55, 0.5, 0.7], arrive * arrive * 0.3));
  }

  // A reticle closes around Earth when the way home is in mind.
  if (turn > 0.01) {
    const r = mix(0.11, 0.065, easeOut(turn)) * (1 + arrive * 4);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2 + (1 - turn) * 0.8;
      front.push(glow([earth[0] + Math.sin(a) * r, earth[1] + Math.cos(a) * r], [0.004, 0.03], [1, 0.75, 0.5], turn * (1 - arrive) * 1.6, a));
    }
  }

  const drift: Vec2 = [rest[0] + Math.sin(time * 0.11) * 0.012 - pointer[0] * 0.02, rest[1] + Math.sin(time * 0.08 + 1) * 0.012 - pointer[1] * 0.015];

  const turned = (age - 30) * 0.035 + spin;
  // Narrow screens rock the ship through a wide arc that keeps it clear of Earth.
  const tumble = st.stacked ? 0.9 + Math.sin(turned * 1.5) * 0.45 : 0.75 + turned;
  const aim = Math.atan2(earth[0] - drift[0], earth[1] - drift[1]);
  const delta = Math.atan2(Math.sin(aim - tumble), Math.cos(aim - tumble));
  const pitch = tumble + delta * turn;
  const travel = go * go * (3 - 2 * go) * 0.4 + go * go * 0.6;
  const scale = 1 / (1 + go * go * 14);
  const body: Body = {
    part: "ship", pivot: SHIP_MID, dist: 1.1,
    at: [mix(drift[0], earth[0], travel * 0.95), mix(drift[1], earth[1], travel * 0.95)],
    len: (shipLen / 0.43) * scale * mix(1, 0.8, turn), pitch,
    // Mostly the steel flank, with the shield edge swinging through.
    roll: mix(2.1 + (st.stacked ? turned * 3 : Math.sin(time * 0.07) * 0.8 + spin * 0.6), 2.2, turn),
    lean: mix(0.3 + Math.sin(time * 0.06 + 2) * 0.35, -0.9 * smooth(0, 0.5, go), turn),
    alpha: 1 - smooth(0.85, 1, go),
    light: { ...LIGHT, under: [0.6 * burn, 0.7 * burn, 1.1 * burn] },
  };

  const tail = onBody(body, [0, SPLIT - 0.015, 0]).at;
  if (burn > 0) {
    out.push(jet(tail, pitch, body.len * 0.7, 0.5 + burn * 0.6, 0.35, 1, { alpha: burn * 0.8 * (body.alpha ?? 1) }));
    front.push(glow(tail, body.len * 0.08, [0.85, 0.9, 1], burn * 0.7));
  }

  // Thrusters.
  const burst = Math.sin(Math.PI * clamp(turn));
  const idle = (time % 9) / 9;
  const puff = (y: number, side: number, amt: number) => {
    if (amt < 0.01) return;
    const from = along(body.at, pitch, (y - SHIP_MID) * body.len, side * RADIUS * body.len);
    front.push(gas(from, pitch + side * Math.PI / 2, body.len * 0.05, body.len * 0.1, amt * 0.6, time * 2 + y));
  };
  const side = delta > 0 ? -1 : 1;
  puff(0.9, side, burst);
  puff(0.62, -side, burst);
  puff(0.88, 1, smooth(0.5, 0.53, idle) * (1 - smooth(0.58, 0.68, idle)) * 0.7 * (1 - turn));

  // Beacon fixed to the hull.
  const beacon = onBody(body, [Math.sin(2.6) * RADIUS * -1, 0.8, Math.cos(2.6) * RADIUS]);
  const blink = Math.pow(Math.max(0, Math.sin(time * 1.8)), 16) * smooth(-0.005, 0.01, beacon.facing) * (1 - go);
  front.push(glow(beacon.at, 0.03, [1, 0.3, 0.15], blink * 0.8), glow(beacon.at, 0.008, [1, 0.85, 0.75], blink * 2));

  // Ice crystals glint only where they pass near the ship.
  for (const [r1, r2, r3, r4] of ICE) {
    const depth = r3 * r3;
    const span = shipLen * 1.6;
    const u = ((r1 + time * (0.004 + depth * 0.01)) % 1) - 0.5;
    const p: Vec2 = [rest[0] + u * span - pointer[0] * 0.06 * depth, rest[1] + (r2 - 0.5) * span * 0.8 - pointer[1] * 0.05 * depth];
    const near = 1 - smooth(0.2, 0.75, Math.hypot(p[0] - rest[0], p[1] - rest[1]) / shipLen);
    const glint = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(time * (0.5 + r4) + r4 * 40)), 6);
    const s = glow(p, 0.004 + depth * 0.006, [0.9, 0.92, 1], near * glint * 0.7 * (1 - go));
    (depth > 0.5 ? front : out).push(s);
  }
  return { time, backdrop: b, sprites: out, bodies: [body], front };
}
