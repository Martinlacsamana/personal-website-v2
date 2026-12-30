import { beat, NIGHT } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

export function AboutHero() {
  return (
    <section id="background-intro" className="shell flex min-h-svh flex-col justify-center pt-24 pb-[30svh]" {...beat(NIGHT.open)} data-clear="">
      <h1 className="serif-display text-[clamp(3rem,1.4rem+6vw,7rem)]">
        {about.heading.map((line, i) => <span key={line} className={`block ${i ? "italic text-ink-2" : ""}`}>{line} </span>)}
      </h1>
      <div className="spine mt-8 md:mt-12">
        <p className="max-w-[30ch] font-serif text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-[1.3] text-ink-2">
          <Rich text={about.intro} />
        </p>
      </div>
    </section>
  );
}
