"use client";

import { motion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { INTRO_ID } from "./content";
import Lamp, { riseIn } from "./Lamp";

function scrollToIntro() {
  document.getElementById(INTRO_ID)?.scrollIntoView({ behavior: "smooth" });
}

function ScrollArrow() {
  return (
    // animate-bounce overrides the rise transform on this element, so only the fade shows.
    <motion.div
      {...riseIn}
      className="absolute bottom-20 z-50 mb-8 animate-bounce"
      onClick={scrollToIntro}
    >
      <ArrowDown className="h-8 w-8 cursor-pointer rounded-full border p-1 text-foreground hover:border-brand-cyan hover:text-brand-cyan" />
    </motion.div>
  );
}

export default function Hero() {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background">
      <Lamp footer={<ScrollArrow />}>
        <motion.h1
          {...riseIn}
          className="mt-8 bg-foreground/90 bg-clip-text py-4 text-center text-4xl font-medium tracking-tight text-transparent md:text-7xl"
        >
          Behind the Computer <br /> who am I?
        </motion.h1>
      </Lamp>
    </div>
  );
}
