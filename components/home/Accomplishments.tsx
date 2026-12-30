import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { beat, PHASES } from "@/components/scene/phases";
import { Arrow } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import { ScrollCue } from "@/components/ui/ScrollCue";
import { Section } from "@/components/ui/Section";
import { accomplishments, desktopLayout, type Accomplishment, type CardImage, type Highlight, type Stat } from "@/content/accomplishments";
import { sections } from "@/content/intro";
import type { ExternalLink } from "@/content/types";
import { featured, fullTitle, hasMore, hasTucked } from "@/lib/highlights";
import { FOLDED, mosaic, pairs, type Cell } from "@/lib/mosaic";
import { youtubeId } from "@/lib/video";
import { Figure, MoreButton, Mosaic, PlayButton, PlayCaption } from "./Mosaic";

function More({ link, about }: { link: ExternalLink; about: string }) {
  const inner = <><span className="link-text">{link.label}</span><span className="sr-only">: {about}</span></>;
  if (link.href.startsWith("/")) return <Link href={link.href} className="link card-link">{inner}<Arrow dir="right" /></Link>;
  return <OutLink href={link.href} className="link card-link">{inner}<Arrow dir="out" /></OutLink>;
}

const Stats = ({ stats }: { stats?: Stat[] }) =>
  stats?.length ? (
    <dl className="card-stats">
      {stats.map((s) => (
        <div key={s.value + s.label}>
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
function Cover({ item, sizes, children }: { item: Highlight; sizes: string; children?: ReactNode }) {
  const { image } = item;
  const video = videoOf(item);
  const art = image && (
    <span className="cover-art" style={{ "--ratio": (image.width / image.height).toFixed(3) } as CSSProperties}>
      <Pic image={image} sizes={sizes} />
      {image.inset && <span className="cover-inset"><Pic image={image.inset} sizes="10rem" /></span>}
    </span>
  );
  return (
    <div className="cover" data-kind={image?.kind ?? "none"} data-over={children ? "" : undefined}>
      {video ? <PlayButton {...video}>{art}</PlayButton> : art}
      {children}
    </div>
  );
}

/** A large card built around one video: the speaker stands in open sky and the figures sit beneath. */
function Stage({ item, video, image, children }: { item: Highlight; video: NonNullable<ReturnType<typeof videoOf>>; image: CardImage; children: ReactNode }) {
  return (
    <div className="stage">
      <PlayButton {...video} label="Play video">
        <span className="stage-sky">
          <svg className="stage-orbit" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            <g transform="rotate(-16 330 200)">
              <ellipse cx="330" cy="200" rx="290" ry="92" />
              <ellipse cx="330" cy="200" rx="210" ry="150" />
              <circle cx="560" cy="256" r="4" />
            </g>
          </svg>
          {image.inset && <span className="stage-inset" data-cutout={image.inset.cutout || undefined} style={{ "--ratio": (image.inset.width / image.inset.height).toFixed(3) } as CSSProperties}><Pic image={image.inset} sizes="(min-width: 700px) 16rem, 40vw" /></span>}
          <span className="stage-figure" data-cutout={image.cutout || undefined} style={{ "--ratio": (image.width / image.height).toFixed(3) } as CSSProperties}><Pic image={image} sizes="(min-width: 700px) 30rem, 80vw" /></span>
        </span>
      </PlayButton>
      <div className="stage-copy">
        {children}
        {item.text && <p className="card-text">{item.text}</p>}
        <Points points={item.points} />
      </div>
    </div>
  );
}

function Entry({ item, big }: { item: Highlight; big: boolean }) {
  const video = videoOf(item);
  const { image, link, title } = item;
  return (
    <li id={item.id} className="entry">
      {image && <span className="entry-thumb" data-kind={image.kind} data-contain={image.contain || undefined}><Pic image={image} sizes={big ? "12rem" : "5rem"} /></span>}
      <div className="entry-copy">
        <h4 className="card-sub">
          {link ? <OutLink href={link.href} className="entry-link">{title}<Arrow dir="out" /></OutLink> : title}
        </h4>
        <Stats stats={item.stats} />
        {item.text && <p className="card-text">{item.text}</p>}
        <Points points={item.points} />
        {video && <PlayButton {...video} />}
      </div>
    </li>
  );
}

function Card({ card, sizes }: { card: Accomplishment; sizes: string }) {
  const [lead, ...rest] = card.highlights;
  if (!lead) return null;
  const video = videoOf(lead);
  const covered = !!(lead.image || video);
  const big = featured(card);
  // On a large card the figure overlaps the foot of the photograph.
  const over = card.size === "large" && lead.image?.kind === "photo" && !video && !!lead.stats?.length;
  const theme = <h3 id={`${card.id}-theme`} className="label card-theme">{card.theme}</h3>;
  // A lone figure without a label reads straight into the title.
  const joined = lead.stats?.length === 1 && !lead.stats[0].label ? lead.stats[0].value : null;
  const title = <h4 className="card-title">{lead.title}</h4>;
  const figures = joined ? (
    <h4 className="card-stats">
      <span className="card-joined">
        <span className="display card-figure tabular-nums"><Figure value={joined} /></span>{" "}
        <span className="card-title">{lead.title}</span>
      </span>
    </h4>
  ) : <Stats stats={lead.stats} />;
  const more = hasMore(card);
  if (card.size === "large" && video && lead.image && !lead.link && !rest.length && !card.quote && !more) {
    return (
      <article id={lead.id} className="card" data-size={card.size} data-stage="" aria-labelledby={`${card.id}-theme`}>
        {theme}
        <div className="card-inner">
          <Stage item={lead} video={video} image={lead.image}>{figures}{!joined && title}</Stage>
        </div>
      </article>
    );
  }
  return (
    <article id={lead.id} className="card" data-size={card.size} data-featured={big || undefined} data-serif={card.serif || undefined} data-bare={covered ? undefined : ""} aria-labelledby={`${card.id}-theme`}>
      {theme}
      <div className="card-inner">
        <div className="card-head">
          {covered && <Cover item={lead} sizes={sizes}>{over ? <div className="cover-copy">{figures}</div> : undefined}</Cover>}
          <div className="card-lead">
            {!over && figures}
            {!joined && title}
            {video && !lead.title.includes(video.title) && <PlayCaption {...video} />}
            {lead.text && <p className="card-text">{lead.text}</p>}
            <Points points={lead.points} />
            {lead.link && <More link={lead.link} about={fullTitle(lead)} />}
          </div>
        </div>
        {(rest.length > 0 || card.quote || more) && (
          <div className="card-rest">
            {rest.length > 0 && <ul className="entries">{rest.map((h) => <Entry key={h.title} item={h} big={big} />)}</ul>}
            {card.quote && <blockquote className="card-quote">“{card.quote}”</blockquote>}
            {(more || hasTucked(card)) && <div className="card-foot" data-phone={more ? undefined : ""}><MoreButton card={card} /></div>}
          </div>
        )}
      </div>
    </article>
  );
}

const area = (c: Cell) => `${c.row + 1} / ${c.col + 1} / span ${c.rows} / span ${c.cols}`;
/** On wide screens cards sit at uneven heights and drift apart slightly with the scroll. */
const LOOSE = [[0, 0], [3, 24], [0, 10], [5, -18], [1.5, 20], [2, -14], [6, 16]];

export function Accomplishments() {
  if (!accomplishments.length) return null;
  const kinds = accomplishments.map((a) => a.size);
  const { cells, cols } = mosaic(kinds, desktopLayout);
  const halves = pairs(kinds);
  const credits = [...new Set(accomplishments.flatMap((a) => a.highlights.flatMap((h) => [h.image?.credit, h.image?.inset?.credit])).filter(Boolean))];
  return (
    <Section id="accomplishments" wide {...sections.accomplishments} {...beat(PHASES.cutoff)}>
      <ScrollCue />
      <Mosaic count={accomplishments.length} style={{ "--cols": cols } as CSSProperties}>
        {accomplishments.map((a, i) => {
          const share = (cells[i].cols / cols) * (a.size === "small" ? 0.45 : 1);
          const sizes = `(min-width: 1100px) ${Math.ceil(share * 100)}vw, (min-width: 700px) ${halves[i].cols === 2 ? 100 : 50}vw, 100vw`;
          return (
            <div key={a.id} id={a.id} tabIndex={-1} data-card={i} data-fold={i >= FOLDED || undefined}
              style={{ "--area": area(cells[i]), "--half": area(halves[i]), "--drop": `${LOOSE[i % LOOSE.length][0]}rem`, "--drift": LOOSE[i % LOOSE.length][1] } as CSSProperties}>
              <Card card={a} sizes={sizes} />
            </div>
          );
        })}
      </Mosaic>
      {credits.length > 0 && <p className="credit mt-6">Images: {credits.join(" · ")}</p>}
    </Section>
  );
}
