"use client";

import { cn } from "@/lib/utils";
import { experiences } from "./content";
import ExperienceCard from "./ExperienceCard";
import ExperienceCardMobile from "./ExperienceCardMobile";
import { useScrollReveal } from "./useScrollReveal";

// Oldest first on narrow screens, newest first from 640px up.
const ORDER = [
  "order-1 sm:order-5",
  "order-2 sm:order-4",
  "order-3 sm:order-3",
  "order-4 sm:order-2",
  "order-5 sm:order-1",
];

export default function Experiences() {
  useScrollReveal(".experience-card");

  return (
    <div className="flex flex-col items-center justify-center w-full pb-24 md:-mt-28 space-y-28">
      <div id="experiences" className="relative text-center scroll-mt-20 -mb-12">
        <h1 className="text-4xl font-bold text-foreground opacity-80 tracking-wide hidden md:block">WORK EXPERIENCE</h1>
        <p className="text-xl text-foreground opacity-80 mt-4 hidden md:block">
          Striving to develop <span className="text-highlight">impactful</span> tech.
        </p>
      </div>

      {experiences.map((experience, index) => (
        <div key={experience.company} id={experience.id} className={cn("experience-card", ORDER[index])}>
          <div className="hidden md:block">
            <ExperienceCard experience={experience} />
          </div>
          <div className="md:hidden">
            <ExperienceCardMobile experience={experience} />
          </div>
        </div>
      ))}
    </div>
  );
}
