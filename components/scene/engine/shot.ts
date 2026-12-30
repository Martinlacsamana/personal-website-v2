import type { Vec2 } from "./math";
import type { Backdrop } from "./renderer";

/** An empty band in the page where the vehicle may fly on narrow screens. Screen units. */
export type Gap = { top: number; bottom: number; at: number; pinned: boolean; caption: number };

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
  /** Runs of page content the scene should stay clear of. */
  blocks?: { top: number; bottom: number }[];
  /** Bottom of the region that staged passages occupy. */
  floor?: number;
  /** An opening in the page that invites the ship in. */
  dock?: { at: Vec2; width: number; left: number; amount: number };
  /** 0..1 how far the ship stands back while a past role is open. */
  aside?: number;
  /** 0..1 how much page content covers the screen. */
  covered: number;
};

export type Input = {
  progress: number;
  time: number;
  /** Seconds since the shot began. */
  age: number;
  pointer: Vec2;
  /** Extra tumble given by dragging, in radians. */
  spin: number;
  /** 0..1 intent to return home on the lost shot. */
  homeward: number;
  depart: number;
  /** 0..1 arrival of the Earth imagery. */
  earth: number;
  /** Quality tier, 0 (cheapest) to 3. */
  tier: number;
};

export const backdrop = (): Backdrop => ({
  horizon: [0, -0.3, 2.5], sun: [0.5, -0.05, 0.6, 0], light: [0.3, 0.5, 1, 0], air: [0, 1, 1, 1], plate: [-1, 2, 1, 0],
  globe: [0, 1, 1, 0.5], shift: [0, 0], exposure: 1, stars: [1, 0.02], fire: [0, 0, 0], glare: [0, 0, 0, 0],
  shade: [0, 0], window: [5, 6, 0], lowShade: [0, 0],
});
