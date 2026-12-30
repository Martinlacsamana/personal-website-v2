import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import { Section } from "@/components/ui/Section";
import { accomplishments, type Accomplishment, type CardImage, type Highlight, type Stat } from "@/content/accomplishments";
import { sections } from "@/content/intro";
import type { ExternalLink } from "@/content/types";
import { FOLDED, mosaic } from "@/lib/mosaic";
import { youtubeId } from "@/lib/video";
import { Figure, MoreButton, Mosaic, PlayButton } from "./Mosaic";

function More({ link, about }: { link: ExternalLink; about: string }) {
  const inner = <><span className="link-text">{link.label}</span><span className="sr-only">: {about}</span></>;
  if (link.href.startsWith("/")) return <Link href={link.href} className="link card-link">{inner}<Arrow dir="right" /></Link>;
  return <OutLink href={link.href} className="link card-link">{inner}<Arrow dir="out" /></OutLink>;
}

const Stats = ({ stats }: { stats?: Stat[] }) =>
  stats?.length ? (
    <dl className="card-stats">
      {stats.map((s) => (
        <div key={s.value + s.label} className="flex flex-col-reverse justify-end">
          <dt>{s.label}</dt>
          <dd className="display tabular-nums"><Figure value={s.value} /></dd>
        </div>
      ))}
    </dl>
  ) : null;

const Points = ({ points }: { points?: string[] }) =>
  points?.length ? <ul className="card-points">{points.map((p) => <li key={p}>{p}</li>)}</ul> : null;

const Pic = ({ image, sizes }: { image: CardImage; sizes: string }) => (
  <Image src={image.src} alt={image.alt} fill sizes={sizes} style={image.focus ? { objectPosition: image.focus } : undefined} />
);

const videoOf = (item: Highlight) => {
  const id = item.video && youtubeId(item.video.url);
  return id && item.video ? { id, ...item.video } : null;
};

/** The picture at the head of a card. A video's picture doubles as its play button. */
function Cover({ item, children }: { item: Highlight; children?: ReactNode }) {
  const { image } = item;
  const video = videoOf(item);
  const art = image && <>
    <span className="cover-art" style={image.kind === "screenshot" ? ({ "--ratio": (image.width / image.height).toFixed(3) } as CSSProperties) : undefined}>
      <Pic image={image} sizes="(min-width: 1000px) 45vw, (min-width: 700px) 60vw, 100vw" />
    </span>
    {image.inset && <span className="cover-inset"><Pic image={image.inset} sizes="12rem" /></span>}
  </>;
  return (
    <div className="cover" data-kind={image?.kind ?? "none"} data-over={children ? "" : undefined}>
      {video ? <PlayButton {...video}>{art}</PlayButton> : art}
      {children}
    </div>
  );
}

function Entry({ item }: { item: Highlight }) {
  const video = videoOf(item);
  return (
    <li id={item.id} className="entry">
      {item.image && <span className="entry-thumb" data-kind={item.image.kind}><Pic image={item.image} sizes="5rem" /></span>}
      <div className="min-w-0 flex-1">
        <h4 className="card-sub">
          {item.link ? <OutLink href={item.link.href} className="entry-link">{item.title}<Arrow dir="out" /></OutLink> : item.title}
        </h4>
        <Stats stats={item.stats} />
        {item.text && <p className="card-text">{item.text}</p>}
        <Points points={item.points} />
        {video && <PlayButton {...video} />}
      </div>
    </li>
  );
}

function Card({ card }: { card: Accomplishment }) {
  const [lead, ...rest] = card.highlights;
  if (!lead) return null;
  const covered = !!(lead.image || videoOf(lead));
  // A figure sits on top of a full-bleed picture.
  const over = covered && lead.image?.kind !== "screenshot" && !videoOf(lead) && !!lead.stats?.length;
  const theme = <h3 id={`${card.id}-theme`} className="label card-theme">{card.theme}</h3>;
  // A lone figure without a label reads straight into the title.
  const joined = lead.stats?.length === 1 && !lead.stats[0].label ? lead.stats[0].value : null;
  const title = <h4 className="card-title">{lead.title}</h4>;
  const figures = joined ? (
    <h4 className="card-stats">
      <span className="flex flex-col">
        <span className="display card-figure tabular-nums"><Figure value={joined} /></span>{" "}
        <span className="card-title">{lead.title}</span>
      </span>
    </h4>
  ) : <Stats stats={lead.stats} />;
  const more = card.highlights.some((h) => h.more);
  return (
    <article className="card" data-size={card.size} data-cover={lead.image?.kind} data-serif={card.serif || undefined} data-bare={covered ? undefined : ""} aria-labelledby={`${card.id}-theme`}>
      <div className="card-inner">
        {covered && <Cover item={lead}>{over ? <div className="cover-copy">{theme}{figures}</div> : undefined}</Cover>}
        <div className="card-body">
          <div id={lead.id} className="card-lead">
            {!over && theme}
            {!over && figures}
            {!joined && title}
            {lead.text && <p className="card-text">{lead.text}</p>}
            <Points points={lead.points} />
            {lead.link && <More link={lead.link} about={lead.title} />}
          </div>
          {rest.length > 0 && <ul className="entries">{rest.map((h) => <Entry key={h.title} item={h} />)}</ul>}
          {card.quote && <blockquote className="card-quote">“{card.quote}”</blockquote>}
          {more && <div className="card-foot"><MoreButton card={card} /></div>}
        </div>
      </div>
    </article>
  );
}

export function Accomplishments() {
  if (!accomplishments.length) return null;
  const { cells, cols, rows } = mosaic(accomplishments.map((a) => ({ size: a.size, fill: (a.highlights.length - 1) * 0.8 })));
  const grid = {
    "--cols": cols.map((c) => `minmax(0, ${c}fr)`).join(" "),
    "--rows": rows.map((r) => `minmax(${(r / 10).toFixed(1)}cqi, auto)`).join(" "),
  } as CSSProperties;
  // On tablets large cards take a full row, and so does a card left without a neighbor.
  const halves = accomplishments.filter((a) => a.size !== "large");
  const lone = halves.length % 2 ? halves.at(-1) : undefined;
  const credits = [...new Set(accomplishments.flatMap((a) => a.highlights.map((h) => h.image?.credit)).filter(Boolean))];
  return (
    <Section id="accomplishments" wide {...sections.accomplishments} {...beat(PHASES.cutoff)}>
      <Mosaic count={accomplishments.length} style={grid}>
        {accomplishments.map((a, i) => {
          const c = cells[i];
          return (
            <div key={a.id} id={a.id} tabIndex={-1} data-card={i} data-full={a.size === "large" || a === lone || undefined} data-fold={i >= FOLDED || undefined}
              style={{ "--area": `${c.row + 1} / ${c.col + 1} / span ${c.rows} / span ${c.cols}` } as CSSProperties}>
              <Card card={a} />
            </div>
          );
        })}
      </Mosaic>
      {credits.length > 0 && <p className="credit mt-6">Images: {credits.join(" · ")}</p>}
    </Section>
  );
}
