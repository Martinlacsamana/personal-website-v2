import type { MotionProps } from "framer-motion";

const resting = { x: 0, y: 0, scale: 1, scaleX: 1 };

/** Seconds. */
const durations = { quick: 0.6, base: 0.7, slow: 0.8 };

/** Seconds. */
const delays = { short: 0.1, base: 0.15, long: 0.3 };

/** How far inside the viewport an element must be before it reveals. */
const insets = { shallow: "-40px", base: "-60px", deep: "-80px" };

type RevealOptions = Partial<typeof resting> & {
  duration: keyof typeof durations;
  delay?: keyof typeof delays | number;
  inset?: keyof typeof insets;
};

/**
 * Motion props that fade an element in the first time it scrolls into view.
 * `x`, `y`, `scale`, and `scaleX` set where it starts. A numeric `delay` is in seconds.
 */
export function reveal({ duration, delay, inset, ...from }: RevealOptions): MotionProps {
  const to: Partial<typeof resting> = {};
  for (const key of Object.keys(from) as (keyof typeof resting)[]) {
    to[key] = resting[key];
  }

  return {
    initial: { opacity: 0, ...from },
    whileInView: { opacity: 1, ...to },
    viewport: { once: true, margin: inset && insets[inset] },
    transition: {
      duration: durations[duration],
      delay: typeof delay === "string" ? delays[delay] : delay,
      ease: "easeOut",
    },
  };
}
