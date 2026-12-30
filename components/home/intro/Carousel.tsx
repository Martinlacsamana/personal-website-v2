"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue } from "framer-motion";
import useMeasure from "react-use-measure";
import { cn } from "@/lib/utils";
import { technologies, type Technology } from "./content";

const LOOP_DURATION_SECONDS = 80;
const LOOP_OFFSET_PX = 8;
// The logos render twice so the strip can loop.
const PASSES = ["first", "second"];

function CarouselLogo({ name, logo, small }: Technology) {
  return (
    <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 flex items-center justify-center">
      <img
        src={logo}
        alt={`${name} logo`}
        className={cn("max-w-full max-h-full w-auto h-auto object-contain", small && "scale-75")}
      />
    </div>
  );
}

export default function Carousel() {
  const [ref, { width }] = useMeasure();
  const x = useMotionValue(0);

  useEffect(() => {
    const end = -width / 2 - LOOP_OFFSET_PX;
    const controls = animate(x, [0, end], {
      ease: "linear",
      duration: LOOP_DURATION_SECONDS,
      repeat: Infinity,
      repeatType: "loop",
    });
    return controls.stop;
  }, [x, width]);

  return (
    <main className="pb-8 pt-2 md:pt-6 relative group w-screen -ml-bleed left-1/2">
      <motion.div
        className="absolute left-0 flex gap-20 transition-opacity duration-300 group-hover:opacity-30"
        ref={ref}
        style={{ x }}
      >
        {PASSES.map((pass) =>
          technologies.map((technology) => (
            <CarouselLogo key={`${pass}-${technology.name}`} {...technology} />
          )),
        )}
      </motion.div>

      <div className="absolute inset-x-0 top-0 opacity-0 h-32 md:h-40 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
        <p className="bg-surface/60 px-6 py-3 rounded-xl text-copy/95 text-lg md:text-xl font-extralight tracking-label uppercase backdrop-blur-sm">
          Technologies Used
        </p>
      </div>
    </main>
  );
}
