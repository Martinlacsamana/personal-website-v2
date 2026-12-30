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
import type { ExternalLink, WorkImage } from "@/content/types";
import { mosaic } from "@/lib/mosaic";
import { youtubeId } from "@/lib/video";
import { Figure, Mosaic, VideoEmbed } from "./Mosaic";
import { Motif } from "./Motif";

function More({ link, about }: { link: ExternalLink; about: string }) {
  const inner = <><span className="link-text">{link.label}</span><span className="sr-only">: {about}</span></>;
  if (link.href.startsWith("/")) return <Link href={link.href} className="link feat-link">{inner}<Arrow dir="right" /></Link>;
  return <OutLink href={link.href} className="link feat-link">{inner}<Arrow dir="out" /></OutLink>;
}

const Fill = ({ image, sizes }: { image: WorkImage; sizes: string }) => (
  <Image src={image.src} alt={image.alt} fill sizes={sizes} quality={85} className="feat-art" style={image.focus ? { objectPosition: image.focus } : undefined} />
);

function Tile({ item }: { item: Accomplishment }) {
  const { kind, title, text, stats, honor, image, motif, video, aside, featured } = item;
  const sizes = featured ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw";
  const embed = video?.embed ? youtubeId(video.url) : null;
  const links = [video ? { label: video.label ?? "Watch video", href: video.url } : null, item.link ?? null].filter((l) => l !== null);
  const look = embed ? "video" : image ? image.kind : motif ? "motif" : aside ? "aside" : stats?.length ? "figure" : "plain";
  return (
    <article className={`feat ${links.length ? "group" : ""}`} data-look={look} data-tone={look === "motif" || (embed && !image) ? motif : undefined} data-linked={links.length === 1 && !embed ? "" : undefined}>
      {embed && <VideoEmbed id={embed} title={title}>{image ? <Fill image={image} sizes={sizes} /> : motif && <Motif name={motif} />}</VideoEmbed>}
      {(look === "artwork" || look === "photo") && image && <Fill image={image} sizes={sizes} />}
      {look === "motif" && motif && <Motif name={motif} />}
      {look === "screenshot" && <Media image={image} sizes={sizes} className="feat-shot" />}
      <div className="feat-body">
        <p className="label">{kind}</p>
        {stats?.length || honor ? (
          <div className="feat-lead">
            {stats?.length ? <dl className="feat-stats">
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="mt-2 text-small text-ink-2">{s.label}</dt>
                  <dd className="display tabular-nums"><Figure value={s.value} /></dd>
                </div>
              ))}
            </dl> : null}
            {honor && (
              <p className="feat-honor">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4v3h-4Z" /></svg>
                <span><span className="display block">{honor.title}</span>{honor.detail && <span className="mt-2 block text-small text-ink-2">{honor.detail}</span>}</span>
              </p>
            )}
          </div>
        ) : <span className="feat-space" />}
        <div>
          <div className={aside ? "feat-aside" : undefined}>
            <h3 className={aside ? "inline font-normal text-ink" : "feat-title"}>{title}</h3>{" "}
            {text && <p className={aside ? "inline" : "mt-2 max-w-[48ch] text-small text-ink-2"}>{text}</p>}
          </div>
          {links.length > 0 && <div className="flex flex-wrap gap-x-6">{links.map((l) => <More key={l.href} link={l} about={title} />)}</div>}
        </div>
      </div>
    </article>
  );
}

/** Short entries share a row on phones. */
const compact = (a: Accomplishment) => !a.featured && !a.image && !a.video && (a.stats?.length ?? 0) <= 1 && (a.text?.length ?? 0) < 60;

export function Accomplishments() {
  if (!accomplishments.length) return null;
  const phone = mosaic(accomplishments.map((a) => !compact(a)), 2);
  const wide = accomplishments.map((a) => !!a.featured);
  const tablet = mosaic(wide, 2);
  const desktop = mosaic(wide, 3, 4);
  return (
    <Section id="accomplishments" {...sections.accomplishments} {...beat(PHASES.cutoff)}>
      <Mosaic count={accomplishments.length}>
        {accomplishments.map((a, i) => (
          <li key={a.id} id={a.id} tabIndex={-1} data-featured={a.featured || undefined} data-half={phone[i] === 3 || undefined}
            style={{ "--s1": phone[i], "--s2": tablet[i], "--s3": desktop[i] } as CSSProperties}>
            <Tile item={a} />
          </li>
        ))}
      </Mosaic>
    </Section>
  );
}
