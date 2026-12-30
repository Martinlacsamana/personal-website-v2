import { smooth } from "./math";
import type { Frame, Renderer, Sprite } from "./renderer";

/** Draws `frame` emerging from darkness as `fade` runs 0..1 over the last snapshot. */
export function renderThroughDark(renderer: Renderer, frame: Frame, fade: number) {
  const k = smooth(0.3, 1, fade);
  const b = frame.backdrop;
  b.exposure *= k;
  if (b.glows) b.glows = b.glows.map((g) => ({ ...g, alpha: (g.alpha ?? 1) * k }));
  b.shift = [b.shift[0], b.shift[1] + (1 - k) * 0.2];
  if (frame.bodies) frame.bodies = frame.bodies.map((v) => ({ ...v, alpha: (v.alpha ?? 1) * k }));
  const dim = (list: Sprite[]) => list.map((v) => ({ ...v, alpha: (v.alpha ?? 1) * k }));
  frame.sprites = dim(frame.sprites);
  if (frame.front) frame.front = dim(frame.front);
  renderer.render(frame, smooth(0, 0.4, fade));
}
