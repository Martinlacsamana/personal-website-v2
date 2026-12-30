"use client";

import { motion } from "framer-motion";
import { familyPhoto } from "./content";
import GlowPhoto from "./GlowPhoto";
import { reveal } from "./reveal";
import Section from "./Section";
import SectionHeading from "./SectionHeading";

const copyClassName = "text-lg leading-relaxed text-copy";

export default function MyRoots() {
  return (
    <Section className="py-24">
      <div className="flex flex-col items-center gap-14 md:flex-row">
        <motion.div
          {...reveal({ x: -30, duration: "base", inset: "deep" })}
          className="flex-1 space-y-6"
        >
          <SectionHeading accent="roots..." accentClassName="from-cyan-400 to-teal-300">
            {"It stems from my "}
          </SectionHeading>

          <p className={copyClassName}>
            I&apos;m the youngest of two older brothers and the son of immigrant parents who paved
            the way for me to grow and thrive. Each of them faced hardship, yet met life&apos;s
            toughest moments with purpose.
          </p>

          <p className={copyClassName}>
            They&apos;ve taught me many things -- but what stayed with me most is ambition rooted in
            kindness. Love your family. Love your friends. Love what you do.{" "}
            <span className="font-bold text-foreground">
              And when you feel lost, lead with love.
            </span>{" "}
            Let it guide you through hard work, passion, and pain. Above all, be the kind of person
            younger Martin would look up to.
          </p>
        </motion.div>

        <motion.div
          {...reveal({ scale: 0.95, duration: "slow", delay: "base", inset: "deep" })}
          className="flex flex-1 justify-center"
        >
          <GlowPhoto
            {...familyPhoto}
            className="aspect-square w-100 max-w-md"
            glowClassName="from-cyan-500/30 via-fuchsia-500/20 to-violet-500/30 opacity-60 group-hover:opacity-80"
          />
        </motion.div>
      </div>
    </Section>
  );
}
