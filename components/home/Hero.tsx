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
            <span className="portrait">
              <Image {...site.portrait} alt={site.portrait.alt} sizes="112px" quality={85} preload />
            </span>
            <div className="hero-lines">
              <p className="text-lead">{title}{org && <> <span className="whitespace-nowrap">@ {org}</span></>}</p>
              <a href={`#${next}`} className="link"><span className="link-text">Begin the climb</span><Arrow dir="down" /></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
