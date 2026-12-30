"use client";

import { motion } from "framer-motion";
import { INTRO_ID } from "./content";
import { reveal } from "./reveal";
import Section from "./Section";

export default function PersonalityIntro() {
  return (
    <Section id={INTRO_ID} className="scroll-mt-32 py-20">
      <motion.div
        {...reveal({ y: 30, duration: "slow", inset: "deep" })}
        className="flex flex-col items-center"
      >
        <h2 className="text-center text-2xl font-light tracking-tight text-foreground lg:text-4xl">
          I am authentically myself - overtly
          <span className="font-semibold text-cyan-400 opacity-90"> ambitious</span>, partly{" "}
          <span className="italic text-rose-400/90">sarcastic</span>, and perpetually{" "}
          <span className="text-slate-400 underline">caffeinated</span>. Most importantly...
        </h2>
      </motion.div>
    </Section>
  );
}
