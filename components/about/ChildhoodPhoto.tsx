"use client";

import { motion } from "framer-motion";
import { childhoodPhoto } from "./content";
import GlowPhoto from "./GlowPhoto";
import { reveal } from "./reveal";
import Section from "./Section";

export default function ChildhoodPhoto() {
  return (
    <Section className="py-24">
      <div className="flex flex-col items-center space-y-12">
        <GlowPhoto
          {...childhoodPhoto}
          {...reveal({ scale: 0.96, duration: "slow", inset: "deep" })}
          className="aspect-video w-full max-w-2xl"
          glowClassName="from-cyan-500/25 via-transparent to-fuchsia-500/25 opacity-50 group-hover:opacity-75"
        />

        <motion.div
          {...reveal({ y: 20, duration: "base", delay: "base", inset: "shallow" })}
          className="max-w-2xl px-4 text-center"
        >
          <p className="bg-linear-to-r/srgb from-copy-light via-foreground to-copy bg-clip-text text-xl font-light leading-relaxed tracking-tight text-transparent md:text-2xl">
            &ldquo;My mission became clear: observe my role models, face the unknown, and make a
            difference where I can.&rdquo;
          </p>
        </motion.div>

        <motion.div
          {...reveal({ scaleX: 0, duration: "slow", delay: "long" })}
          className="flex w-full justify-center pt-4"
        >
          <div className="h-px w-1/3 bg-linear-to-r/srgb from-transparent via-cyan-500/60 to-transparent" />
        </motion.div>
      </div>
    </Section>
  );
}
