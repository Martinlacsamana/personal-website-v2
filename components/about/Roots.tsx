import { ScrollCue } from "@/components/ui/ScrollCue";
import { beat, NIGHT, stretch } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";
import { Photo } from "./Photo";

export function Roots() {
  const { roots, mission } = about;
  return (
    <>
      <section aria-labelledby="roots-title" className="shell pb-[calc(var(--section)/2)]" {...beat(NIGHT.roots)}>
        <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
          {/* Warms the cool cast of the family photo. */}
          <filter id="warm" colorInterpolationFilters="sRGB">
            <feColorMatrix values="1.1 0.08 0 0 0.01  0.02 0.96 0 0 0  0 0.04 0.7 0 0  0 0 0 1 0" />
          </filter>
        </svg>
        <div className="grid items-center gap-12 lg:grid-cols-[5fr_6fr] lg:gap-20">
          <div data-reveal>
            <h2 id="roots-title" className="serif-display mb-10"><Rich text={roots.heading} /></h2>
            <div className="prose-serif max-w-[38rem] space-y-6">
              {roots.body.map((p, i) => <p key={i} {...(i === roots.body.length - 1 ? beat(NIGHT.hint) : {})}><Rich text={p} /></p>)}
            </div>
          </div>
          <div data-reveal className="max-md:-mx-(--gutter)">
            <Photo photo={roots.photo} sizes="(min-width: 1024px) 50vw, 100vw" className="photo-warm max-md:rounded-none" />
          </div>
        </div>
      </section>
      <section aria-label="Mission" className="dawn">
        <div className="pin-track" data-gap="pinned" {...stretch(NIGHT.dawn, NIGHT.sunrise)} aria-hidden="true" />
        <span className="pin-fallback" {...beat(NIGHT.sunrise)} aria-hidden="true" />
        <ScrollCue from={0.3} to={0.95} />
        <figure className="dawn-stage shell">
          <div data-caption="" className="dawn-copy">
            <div className="dawn-pair">
              <div className="dawn-photo"><Photo photo={mission.photo} sizes="(min-width: 1024px) 560px, 80vw" /></div>
              <blockquote>
                <p className="dawn-words font-serif text-[clamp(1.5rem,1rem+1.8vw,2.75rem)] leading-[1.2] text-balance">“{mission.quote}”</p>
              </blockquote>
            </div>
          </div>
        </figure>
      </section>
    </>
  );
}
