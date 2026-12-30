"use client"
import React from "react"
import { motion } from "framer-motion"
import { reveal } from "./reveal"
import Section from "./Section"

const PersonalityIntro = () => {
  return (
    <Section id="background-intro" className="py-20 scroll-mt-32">
        <motion.div
          {...reveal({ y: 30, duration: 0.8, margin: "-80px" })}
          className="flex flex-col items-center"
        >
           <h2 className="text-center text-2xl lg:text-4xl font-light tracking-tight text-foreground">
            I am authentically myself - overtly<span className="text-cyan-400 opacity-90 font-semibold"> ambitious</span>, partly <span className="text-rose-400/90 italic">sarcastic</span>,{" "}
            and perpetually <span className="text-slate-400 underline">caffeinated</span>. Most importantly...
          </h2>
        </motion.div>
    </Section>
  )
}

export default PersonalityIntro
