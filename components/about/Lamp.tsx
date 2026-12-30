import type { ReactNode } from "react";
import { motion, type MotionProps, type Transition } from "framer-motion";
import { cn } from "@/lib/utils";
import styles from "./Lamp.module.css";

const entrance: Transition = { delay: 0.3, duration: 0.8, ease: "easeInOut" };

const BEAM_WIDTH = { from: "15rem", to: "30rem" };
const GLOW_WIDTH = { from: "8rem", to: "16rem" };
const DIMMED = 0.5;

/** Rises into place whenever it enters the viewport. */
export const riseIn: MotionProps = {
  initial: { opacity: DIMMED, y: 100 },
  whileInView: { opacity: 1, y: 0 },
  transition: entrance,
};

function widen({ from, to }: { from: string; to: string }): MotionProps {
  return { initial: { width: from }, whileInView: { width: to }, transition: entrance };
}

const cones = {
  left: {
    className: cn("right-1/2", styles.coneLeft),
    edge: "left-0",
    fade: styles.fadeRight,
  },
  right: {
    className: cn("left-1/2", styles.coneRight),
    edge: "right-0",
    fade: styles.fadeLeft,
  },
};

function LampCone({ side }: { side: keyof typeof cones }) {
  const cone = cones[side];
  const mask = cn("absolute bottom-0 z-20 bg-background", cone.edge);

  return (
    <motion.div
      initial={{ opacity: DIMMED, width: BEAM_WIDTH.from }}
      whileInView={{ opacity: 1, width: BEAM_WIDTH.to }}
      transition={entrance}
      className={cn("absolute h-56", cone.className)}
    >
      <div className={cn(mask, "h-40 w-full", styles.fadeUp)} />
      <div className={cn(mask, "h-full w-40", cone.fade)} />
    </motion.div>
  );
}

type LampProps = {
  children: ReactNode;
  /** Positioned against the full lamp area, below the content. */
  footer?: ReactNode;
};

export default function Lamp({ children, footer }: LampProps) {
  return (
    <div className="relative z-0 flex h-screen w-full flex-col items-center justify-center overflow-hidden rounded-md bg-background">
      <div className="isolate relative z-0 flex w-full flex-1 scale-y-125 items-center justify-center">
        <LampCone side="left" />
        <LampCone side="right" />
        <div className="absolute top-1/2 h-48 w-full translate-y-12 scale-x-150 bg-background blur-2xl" />
        <div className="absolute top-1/2 z-50 h-48 w-full bg-transparent opacity-10 backdrop-blur-md" />
        <div className="absolute z-50 h-36 w-112 -translate-y-1/2 rounded-full bg-cyan-500 opacity-50 blur-3xl" />
        <motion.div
          {...widen(GLOW_WIDTH)}
          className="absolute z-30 h-36 -translate-y-24 rounded-full bg-cyan-400 blur-2xl"
        />
        <motion.div
          {...widen(BEAM_WIDTH)}
          className="absolute z-50 h-0.5 -translate-y-28 bg-cyan-400"
        />
        <div className="absolute z-40 h-44 w-full -translate-y-50 bg-background" />
      </div>

      <div className="relative z-50 flex -translate-y-80 flex-col items-center px-5">
        {children}
      </div>

      {footer}
    </div>
  );
}
