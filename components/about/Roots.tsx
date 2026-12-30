import { beat, NIGHT } from "@/components/scene/phases";
import { Rich } from "@/components/ui/Rich";
import { about } from "@/content/about";
import { Photo } from "./Photo";

export function Roots() {
  const { roots, mission } = about;
  return (
    <>
      <section aria-labelledby="roots-title" className="passage passage-roots" {...beat(NIGHT.roots)} data-slots="2.4">
        <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
          {/* Warms the cool cast of the family photo. */}
          <filter id="warm" colorInterpolationFilters="sRGB">
            <feColorMatrix values="1.1 0.08 0 0 0.01  0.02 0.96 0 0 0  0 0.04 0.7 0 0  0 0 0 1 0" />
          </filter>
        </svg>
        <div className="shell roots-pair">
          <div>
            <h2 id="roots-title" className="serif-display roots-title"><Rich text={roots.heading} /></h2>
            <div className="prose-serif turns max-w-[38rem] space-y-4">
              {roots.body.map((p, i) => <p key={i} data-turn="" {...(i === roots.body.length - 1 ? beat(NIGHT.hint) : {})}><Rich text={p} /></p>)}
            </div>
          </div>
          <div className="roots-photo">
            <Photo photo={roots.photo} sizes="(min-width: 1024px) 50vw, (min-width: 640px) 60vw, 100vw" className="photo-warm" />
          </div>
        </div>
      </section>
      <section aria-label="Mission" className="passage dawn" data-slots="1.4" data-cue="" {...beat(NIGHT.sunrise)}>
        <figure className="shell">
          <div className="dawn-pair">
            <div className="dawn-photo"><Photo photo={mission.photo} sizes="(min-width: 1024px) 560px, 80vw" /></div>
            <blockquote>
              <p className="dawn-words font-serif text-[clamp(1.5rem,1rem+1.8vw,2.75rem)] leading-[1.2] text-balance">“{mission.quote}”</p>
            </blockquote>
          </div>
        </figure>
      </section>
    </>
  );
}
