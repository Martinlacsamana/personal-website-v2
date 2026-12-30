import type { MotionProps } from "framer-motion";

const resting = { x: 0, y: 0, scale: 1, scaleX: 1 };

type RevealOptions = Partial<typeof resting> & {
  /** Seconds. */
  duration: number;
  delay?: number;
  /** IntersectionObserver margin, such as "-80px". */
  margin?: string;
};

/**
 * Motion props that fade an element in the first time it scrolls into view.
 * `x`, `y`, `scale`, and `scaleX` set where it starts.
 */
export function reveal({ duration, delay, margin, ...from }: RevealOptions): MotionProps {
  const to: Partial<typeof resting> = {};
  for (const key of Object.keys(from) as (keyof typeof resting)[]) {
    to[key] = resting[key];
  }

  return {
    initial: { opacity: 0, ...from },
    whileInView: { opacity: 1, ...to },
    viewport: { once: true, margin },
    transition: { duration, delay, ease: "easeOut" },
  };
}
