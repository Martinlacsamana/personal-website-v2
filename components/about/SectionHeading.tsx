import type { ReactNode } from "react";
import { motion, type MotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

type SectionHeadingProps = MotionProps & {
  children: ReactNode;
  accent: string;
  /** Gradient stop classes for the accent. */
  accentClassName: string;
  suffix?: string;
};

export default function SectionHeading({
  children,
  accent,
  accentClassName,
  suffix,
  ...motionProps
}: SectionHeadingProps) {
  return (
    <motion.h2 {...motionProps} className="text-2xl font-light tracking-tight md:text-4xl">
      <span className="text-foreground">{children}</span>
      <span
        className={cn(
          "bg-gradient-to-r bg-clip-text font-semibold text-transparent",
          accentClassName,
        )}
      >
        {accent}
      </span>
      {suffix && <span className="text-foreground">{suffix}</span>}
    </motion.h2>
  );
}
