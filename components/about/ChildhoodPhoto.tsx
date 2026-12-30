"use client"
import React from "react"
import { motion } from "framer-motion"
import { reveal } from "./reveal"
import Section from "./Section"
import Image from "next/image"

const ChildhoodPhoto = () => {
  return (
    <Section className="py-24">
        <div className="flex flex-col items-center space-y-12">
          <motion.div
            {...reveal({ scale: 0.96, duration: 0.8, margin: "-80px" })}
            className="relative w-full max-w-2xl aspect-video group"
          >
            <div className="absolute -inset-1 rounded-2xl bg-gradient-to-br from-cyan-500/25 via-transparent to-fuchsia-500/25 blur-md opacity-50 group-hover:opacity-75 transition-opacity duration-500" />
            <div className="relative w-full h-full rounded-2xl overflow-hidden border border-foreground/10">
              <Image
                src="https://personal-website-company-images.s3.us-west-1.amazonaws.com/Background.png"
                alt="Watching my brothers"
                fill
                className="object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            {...reveal({ y: 20, duration: 0.7, delay: 0.15, margin: "-40px" })}
            className="max-w-2xl text-center px-4"
          >
            <p className="text-xl md:text-2xl font-light leading-relaxed tracking-tight bg-gradient-to-r from-copy-light via-foreground to-copy bg-clip-text text-transparent">
              &ldquo;My mission became clear: observe my role models, face the unknown, and make a difference where I can.&rdquo;
            </p>
          </motion.div>

          <motion.div
            {...reveal({ scaleX: 0, duration: 0.8, delay: 0.3 })}
            className="flex justify-center w-full pt-4"
          >
            <div className="h-px w-1/3 bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />
          </motion.div>
        </div>
    </Section>
  )
}

export default ChildhoodPhoto
