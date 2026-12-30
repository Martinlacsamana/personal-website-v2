import Image from "next/image";
import Link from "next/link";
import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { Media } from "@/components/ui/Media";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { accomplishments, type Accomplishment } from "@/content/accomplishments";
import { sections } from "@/content/intro";
import type { ExternalLink } from "@/content/types";
import { TechnologyList } from "./Technologies";

function More({ link, about }: { link: ExternalLink; about: string }) {
  const inner = <><span className="link-text">{link.label}</span><span className="sr-only">: {about}</span></>;
  if (link.href.startsWith("/")) return <Link href={link.href} className="link feat-link">{inner}<Arrow dir="right" /></Link>;
  return <OutLink href={link.href} className="link feat-link">{inner}<Arrow dir="out" /></OutLink>;
}

/** Widens the last single tile when that fills a hole at the end of the grid. */
function filler(columns: number) {
  const cells = accomplishments.reduce((n, a) => n + (a.wide ? 2 : 1), 0);
  return cells % columns === columns - 1 ? accomplishments.findLast((a) => !a.wide)?.id : undefined;
}

function Tile({ item }: { item: Accomplishment }) {
  const { kind, title, text, stats, image, link, aside } = item;
  const sizes = item.wide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 30vw, 100vw";
  const look = aside ? "aside" : image ? image.kind : stats?.length ? "figure" : "plain";
  return (
    <article className="feat group" data-look={look}>
      {image?.kind === "artwork" && <div className="feat-art"><Image src={image.src} alt={image.alt} fill sizes={sizes} quality={85} className="object-cover" style={image.focus ? { objectPosition: image.focus } : undefined} /></div>}
      {image?.kind === "screenshot" && <Media image={image} sizes={sizes} className="aspect-[16/10] rounded-none" />}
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
        ) : <span className="feat-space" />}
        <div>
          <div className={aside ? "feat-aside" : undefined}>
            <h3 className={aside ? "inline font-normal text-ink" : "feat-title"}>{title}</h3>{" "}
            {text && <p className={aside ? "inline" : "mt-2 max-w-[46ch] text-small text-ink-2"}>{text}</p>}
          </div>
          {link && <More link={link} about={title} />}
        </div>
      </div>
    </article>
  );
}

export function Accomplishments() {
  if (!accomplishments.length) return null;
  const fill2 = filler(2), fill3 = filler(3);
  return (
    <Section id="accomplishments" {...sections.accomplishments} {...beat(PHASES.cutoff)}>
      <ul className="feats">
        {accomplishments.map((a) => <li key={a.id} data-reveal data-wide={a.wide || undefined} data-fill={a.id === fill2 ? "2" : a.id === fill3 ? "3" : undefined}><Tile item={a} /></li>)}
      </ul>
      <TechnologyList />
    </Section>
  );
}
