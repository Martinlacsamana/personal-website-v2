import Image from "next/image";
import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { site } from "@/content/site";

export function Hero({ next }: { next: string }) {
  const [first, ...rest] = site.name.split(" ");
  const [title, org] = site.role.split(" @ ");
  return (
    <section className="hero" {...beat(PHASES.liftoff)}>
      <div className="shell hero-inner">
        <div className="hero-copy" data-hero="">
          <p className="label mb-5 on-sky">{site.intro}</p>
          <h1 className="display text-display">
            <span className="block">{first}</span> <span className="block">{rest.join(" ")}</span>
          </h1>
          <div className="hero-meta">
            <figure className="flex items-center gap-4">
              <div className="portrait aspect-[4/5] w-14 shrink-0 sm:w-20">
                <Image src={site.portrait.src} alt={site.portrait.alt} fill sizes="96px" preload />
              </div>
              <figcaption className="order-2 flex flex-col">
                <span className="text-lead">{title}{org && <> <span className="whitespace-nowrap">@ {org}</span></>}</span>
                <span className="text-small text-ink-2">Portrait {site.portraitCaption}</span>
              </figcaption>
            </figure>
            <a href={`#${next}`} className="link"><span className="link-text">Begin the climb</span><Arrow dir="down" /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
