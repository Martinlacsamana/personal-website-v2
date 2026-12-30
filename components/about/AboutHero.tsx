import { beat, NIGHT } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

export function AboutHero() {
  return (
    <section id="background-intro" className="passage passage-open" data-slots="0.8" {...beat(NIGHT.open)} data-clear="">
      <div className="shell">
        <h1 className="serif-display text-[clamp(3rem,min(1.4rem+6vw,12svh),7rem)]">
          {about.heading.map((line, i) => <span key={line} className={`block ${i ? "italic text-ink-2" : ""}`}>{line} </span>)}
        </h1>
        <div className="spine mt-8 md:mt-12">
          <p className="max-w-[30ch] font-serif text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-[1.3] text-ink-2">
            <Rich text={about.intro} />
          </p>
        </div>
      </div>
    </section>
  );
}
