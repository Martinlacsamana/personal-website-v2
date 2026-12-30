import { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { site } from "@/content/site";

/** A frameless cutout, graded to the dusk light and dissolved below the shoulders. */
function Portrait() {
  const { src, srcSet, sizes, alt, width, height } = getImageProps({ ...site.portrait, sizes: "(min-width: 640px) 240px, 120px", quality: 85 }).props;
  return (
    <div className="portrait-glow">
      <div className="portrait" style={{ "--portrait": `url("${src}")` } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the light mask reuses this optimized source */}
        <img src={src} srcSet={srcSet} sizes={sizes} alt={alt} width={width} height={height} fetchPriority="high" />
      </div>
    </div>
  );
}

export function Hero({ next }: { next: string }) {
  const [first, ...rest] = site.name.split(" ");
  const [title, org] = site.role.split(" @ ");
  return (
    <section className="hero" {...beat(PHASES.liftoff)}>
      <div className="shell hero-inner">
        <div className="hero-copy" data-hero="">
          <Portrait />
          <p className="label on-sky hero-intro">{site.intro}</p>
          <h1 className="display">
            <span className="block">{first}</span> <span className="block">{rest.join(" ")}</span>
          </h1>
          <div className="hero-meta">
            <p className="text-lead">{title}{org && <> <span className="whitespace-nowrap">@ {org}</span></>}</p>
            <a href={`#${next}`} className="link"><span className="link-text">Begin the climb</span><Arrow dir="down" /></a>
          </div>
        </div>
      </div>
    </section>
  );
}
