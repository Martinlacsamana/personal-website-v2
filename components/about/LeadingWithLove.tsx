"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import { loveCards, type LoveCard } from "./content";
import { reveal } from "./reveal";
import Section from "./Section";
import SectionHeading from "./SectionHeading";

const CARD_STAGGER = 0.15;
const CARD_HOVER_LIFT = -6;

const copyClassName = "text-base leading-relaxed text-copy md:text-lg";

function Card({ card, index }: { card: LoveCard; index: number }) {
  return (
    <motion.div
      // whileHover shares this transition, including the stagger delay.
      {...reveal({ y: 40, duration: "quick", delay: index * CARD_STAGGER, inset: "base" })}
      whileHover={{
        y: CARD_HOVER_LIFT,
        boxShadow: `0 20px 40px -12px rgba(${card.glowRgb}, 0.25)`,
      }}
      className={clsx(
        "group relative overflow-hidden rounded-2xl border bg-foreground/4 p-5 backdrop-blur-md",
        card.borderClassName,
      )}
    >
      <div
        className={clsx(
          "pointer-events-none absolute inset-0 bg-linear-to-br/srgb to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100",
          card.tintClassName,
        )}
      />
      <div className="relative z-10">
        <span className="mb-4 block text-2xl">{card.emoji}</span>
        <p className="text-copy-sm leading-relaxed text-copy">
          <span className={clsx("font-medium", card.highlightClassName)}>{card.highlight}</span>{" "}
          {card.text}
        </p>
      </div>
    </motion.div>
  );
}

export default function LeadingWithLove() {
  return (
    <Section className="py-16" contentClassName="flex flex-col space-y-8">
      <SectionHeading
        {...reveal({ y: 30, duration: "base", inset: "deep" })}
        accent="love"
        accentClassName="from-cyan-400 to-cyan-300"
        suffix="."
      >
        {"I lead with "}
      </SectionHeading>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {loveCards.map((card, index) => (
          <Card key={card.highlight} card={card} index={index} />
        ))}
      </div>

      <motion.div
        {...reveal({ y: 30, duration: "base", delay: "short", inset: "base" })}
        className="relative border-l-2 border-cyan-500/40 pl-6"
      >
        <div className="absolute bottom-0 left-0 top-0 w-px bg-linear-to-b/srgb from-cyan-400/60 via-cyan-500/20 to-transparent" />
        <p className={copyClassName}>
          <span className="mb-2 block text-sm font-semibold uppercase tracking-wide text-rose-300/90">
            My why
          </span>
          Life is beautiful because it&apos;s impermanent. It&apos;s fragile and fleeting — and love
          is how we weave color into our daily lives through the work we do, the attitude we
          manifest, and the smiles we share.
        </p>
        <p className={clsx(copyClassName, "mt-4")}>
          Love fuels everything I do. My goal is simple: to leave the world better than I found it —
          for those I love, and for the family I hope to raise. And I believe{" "}
          <span className="font-semibold text-foreground">
            software can spark change far beyond what I could ever do alone.
          </span>
        </p>
      </motion.div>
    </Section>
  );
}
