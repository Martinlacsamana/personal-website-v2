import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { accomplishments, type Accomplishment } from "@/content/accomplishments";
import { sections } from "@/content/intro";
import type { ExternalLink } from "@/content/types";
import { mosaic } from "@/lib/mosaic";

function More({ link, about, lead }: { link: ExternalLink; about: string; lead?: boolean }) {
  const className = lead ? "button button-quiet feat-link" : "link feat-link";
  const inner = <><span className={lead ? undefined : "link-text"}>{link.label}</span><span className="sr-only">: {about}</span></>;
  if (link.href.startsWith("/")) return <Link href={link.href} className={className}>{inner}<Arrow dir="right" /></Link>;
  return <OutLink href={link.href} className={className}>{inner}<Arrow dir="out" /></OutLink>;
}

function Tile({ item }: { item: Accomplishment }) {
  const { kind, title, text, stats, image, link, aside, featured } = item;
  const sizes = featured ? "(min-width: 1024px) 40vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw";
  return (
    <article className={`feat ${link ? "group" : ""}`} data-linked={link ? "" : undefined} data-look={aside ? "aside" : undefined}>
      {image?.kind === "artwork" && (
        <div className="feat-media feat-art">
          <Image src={image.src} alt={image.alt} fill sizes={sizes} quality={85} className="object-cover" style={image.focus ? { objectPosition: image.focus } : undefined} />
        </div>
      )}
      {image?.kind === "screenshot" && <Media image={image} sizes={sizes} className="feat-media" />}
      <div className="feat-body">
        <p className="label">{kind}</p>
        {stats?.length ? (
          <dl className="feat-stats">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse">
                <dt className="mt-2 text-small text-ink-2">{s.label}</dt>
                <dd className="display tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <div className="feat-copy">
          <div className={aside ? "feat-aside" : undefined}>
            <h3 className={aside ? "inline font-normal text-ink" : "feat-title"}>{title}</h3>{" "}
            {text && <p className={aside ? "inline" : "mt-2 max-w-[52ch] text-small text-ink-2"}>{text}</p>}
          </div>
          {link && <More link={link} about={title} lead={featured} />}
        </div>
      </div>
    </article>
  );
}

/** Short entries share a row on phones. */
const compact = (a: Accomplishment) => !a.featured && !a.image && (a.text?.length ?? 0) < 90;

export function Accomplishments() {
  if (!accomplishments.length) return null;
  const phone = mosaic(accomplishments.map((a) => !compact(a)), 2);
  const tablet = mosaic(accomplishments.map((a) => !!a.featured), 2);
  const desktop = mosaic(accomplishments.map((a) => !!a.featured), 3);
  return (
    <Section id="accomplishments" {...sections.accomplishments} {...beat(PHASES.cutoff)}>
      <ul className="feats">
        {accomplishments.map((a, i) => (
          <li key={a.id} id={a.id} data-reveal data-featured={a.featured || undefined} data-alone={a.featured ? undefined : [tablet[i] === 1 && "t", desktop[i] === 1 && "d"].filter(Boolean).join(" ") || undefined}
            style={{ "--n1": phone[i], "--n2": tablet[i], "--n3": desktop[i] } as CSSProperties}>
            <Tile item={a} />
          </li>
        ))}
      </ul>
    </Section>
  );
}
