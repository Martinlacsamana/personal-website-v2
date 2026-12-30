import { beat, NIGHT, stretch } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";
import { Photo } from "./Photo";

export function Roots() {
  const { roots, mission } = about;
  return (
    <>
      <section aria-labelledby="roots-title" className="shell pb-(--section)" {...beat(NIGHT.roots)}>
        <div className="spine" data-reveal>
          <h2 id="roots-title" className="serif-display mb-10"><Rich text={roots.heading} /></h2>
          <div className="prose-serif max-w-[38rem] space-y-6">
            {roots.body.map((p, i) => <p key={i} {...(i === roots.body.length - 1 ? beat(NIGHT.hint) : {})}><Rich text={p} /></p>)}
          </div>
        </div>
        <div data-reveal className="mt-14 -mx-(--gutter) md:mt-20 md:mr-0 md:ml-[25%]">
          <Photo photo={roots.photo} sizes="(min-width: 768px) 70vw, 100vw" className="max-md:rounded-none" />
        </div>
      </section>
      <section aria-label="Mission">
        <div className="shell">
          <div data-reveal className="spine -mx-(--gutter) max-w-[50rem] md:mr-0">
            <div className="recede">
              <Photo photo={mission.photo} sizes="(min-width: 900px) 800px, 100vw" className="max-md:rounded-none" />
            </div>
          </div>
        </div>
        <div className="dawn">
          <div className="pin-track" data-gap="pinned" {...stretch(NIGHT.dawn, NIGHT.sunrise)} aria-hidden="true" />
          <span className="pin-fallback" {...beat(NIGHT.sunrise)} aria-hidden="true" />
          <figure className="dawn-stage shell">
            <blockquote data-caption="" className="pt-[calc(var(--header)+10svh)]">
              <p data-reveal className="mx-auto max-w-[26ch] text-center font-serif text-[clamp(1.75rem,1.2rem+2.2vw,3.25rem)] leading-[1.2] text-balance">“{mission.quote}”</p>
            </blockquote>
          </figure>
        </div>
      </section>
    </>
  );
}
