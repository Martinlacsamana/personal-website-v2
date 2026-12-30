"use client"
import React from "react"
import { motion } from "framer-motion"
import GlowPhoto from "./GlowPhoto"
import { reveal } from "./reveal"
import Section from "./Section"
import SectionHeading from "./SectionHeading"

const MyRoots = () => {
  return (
    <Section className="py-24">
        <div className="flex flex-col md:flex-row gap-14 items-center">
          <motion.div
            {...reveal({ x: -30, duration: 0.7, margin: "-80px" })}
            className="flex-1 space-y-6"
          >
            <SectionHeading accent="roots..." accentClassName="from-cyan-400 to-teal-300">
              {"It stems from my "}
            </SectionHeading>

            <p className="text-copy text-lg leading-relaxed">
              I'm the youngest of two older brothers and the son of immigrant parents who paved the way for me to grow and thrive. Each of them faced hardship, yet met life's toughest moments with purpose.
            </p>

            <p className="text-copy text-lg leading-relaxed">
              They've taught me many things -- but what stayed with me most is ambition rooted in kindness. Love your family. Love your friends. Love what you do.{" "}
              <span className="text-foreground font-bold">And when you feel lost, lead with love.</span>{" "}
              Let it guide you through hard work, passion, and pain. Above all, be the kind of person younger Martin would look up to.
            </p>
          </motion.div>

          <motion.div
            {...reveal({ scale: 0.95, duration: 0.8, delay: 0.15, margin: "-80px" })}
            className="flex-1 flex justify-center"
          >
            <GlowPhoto
              src="https://personal-website-random-assets.s3.us-west-1.amazonaws.com/CIMG1948.JPG"
              alt="Family journey"
              className="aspect-square w-100 max-w-md"
              glowClassName="from-cyan-500/30 via-fuchsia-500/20 to-violet-500/30 opacity-60 group-hover:opacity-80"
            />
          </motion.div>
        </div>
    </Section>
  )
}

export default MyRoots
