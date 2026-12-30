import { beat } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";

export function AboutHero() {
  return (
    <>
      <section className="shell flex min-h-svh flex-col justify-center pt-28 pb-[36svh]" {...beat(0)} data-clear="">
        <h1 className="display text-[clamp(2.75rem,1.2rem+5.4vw,6rem)]">
          {about.heading.map((line) => <span key={line} className="block">{line} </span>)}
        </h1>
      </section>
      <section id="background-intro" aria-label="Introduction" className="shell section">
        <p data-reveal className="max-w-[24ch] text-[clamp(1.75rem,1.3rem+1.6vw,2.5rem)] leading-[1.25] tracking-tight text-ink-2 md:ml-[16.66%]">
          <Rich text={about.intro} />
        </p>
        <p data-reveal className="mt-16 font-serif text-lead italic text-ink-2 md:ml-[16.66%]">{about.bridge}</p>
      </section>
    </>
  );
}
