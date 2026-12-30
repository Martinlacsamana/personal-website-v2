"use client";
import Image from "next/image";
import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useAudio } from "@/components/layout/AudioProvider";
import { sceneStore } from "@/components/scene/store";
import { useScene } from "@/components/scene/useScene";
import { Arrow, Icon } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import type { Accomplishment, CardImage, Chart, Highlight } from "@/content/accomplishments";
import { fullTitle, imagesOf, inViewer } from "@/lib/highlights";
import { FOLDED, LEAD } from "@/lib/mosaic";
import { youtubeId } from "@/lib/video";

const FIGURE = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/;

/** Only large figures count up. */
const countable = (value: string) => !/\d\s*[–-]\s*\d/.test(value) && Number(value.match(FIGURE)?.[2].replace(/,/g, "")) >= 50;

function countUp(el: HTMLElement, delay: number) {
  const final = el.dataset.count!;
  const m = final.match(FIGURE);
  if (!m) return () => {};
  const [, pre, digits, post] = m;
  const target = Number(digits.replace(/,/g, ""));
  const places = digits.split(".")[1]?.length ?? 0;
  const format = new Intl.NumberFormat("en-US", { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: digits.includes(",") });
  const start = performance.now() + delay;
  let raf = 0, last = -Infinity, shown = final;
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 800));
    // About 25 updates a second is plenty for rolling digits.
    if (t === 1 || now - last > 40) {
      last = now;
      const text = t < 1 ? pre + format.format(target * (1 - Math.pow(1 - t, 3))) + post : final;
      if (text !== shown) el.textContent = shown = text;
    }
    if (t < 1) raf = requestAnimationFrame(tick);
  };
  tick(0);
  return () => {
    cancelAnimationFrame(raf);
    el.textContent = final;
  };
}

/** A large figure. The hidden copy holds its width while it counts. */
export function Figure({ value }: { value: string }) {
  if (!countable(value)) return <span className="figure">{value}</span>;
  return (
    <span className="figure">
      <span className="invisible" aria-hidden="true">{value}</span>
      <span data-count={value} aria-hidden="true">{value}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

type View = { kind: "video"; id: string; url: string; title: string } | { kind: "more"; card: Accomplishment; at?: number };
const ViewContext = createContext<(v: View) => void>(() => {});

/** Where cards sit side by side, grows large cards until they clearly outweigh the rest, and on the wide grid stand taller too. */
function keepLead(grid: HTMLElement) {
  const cards = [...grid.querySelectorAll<HTMLElement>("[data-card] > .card")];
  cards.forEach((c) => c.style.removeProperty("--floor"));
  const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
  if (columns < 2) return;
  const large = cards.filter((c) => c.dataset.size === "large");
  const others = cards.filter((c) => !large.includes(c));
  if (!large.length || !others.length) return;
  const most = Math.max(...others.map((c) => c.offsetWidth * c.offsetHeight)) * LEAD;
  const tallest = columns > 2 ? Math.max(...others.map((c) => c.offsetHeight)) * 1.1 : 0;
  const floors = large.map((c) => {
    const need = Math.ceil(Math.max(most / c.offsetWidth, tallest));
    return c.offsetHeight < need ? need : 0;
  });
  large.forEach((c, i) => floors[i] && c.style.setProperty("--floor", `${floors[i]}px`));
}

/** Brings cards in as they scroll into view, folds long lists on phones, and hosts the shared viewer. */
export function Mosaic({ count, style, children }: { count: number; style: CSSProperties; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const after = useRef<(() => void) | null>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const foldable = count > FOLDED + 1;
  const paused = useScene((s) => s.paused);
  const { pause } = useAudio();

  const show = (v: View) => {
    if (v.kind === "video") pause();
    setView(v);
  };

  /** Runs once the list has rendered in its new state. */
  const settle = (next: boolean, then: () => void) => {
    after.current = then;
    setOpen(next);
  };

  useLayoutEffect(() => {
    const then = after.current;
    after.current = null;
    then?.();
  }, [open]);

  useLayoutEffect(() => {
    const grid = root.current!;
    let width = -1;
    const fit = () => {
      if (grid.clientWidth === width) return;
      width = grid.clientWidth;
      keepLead(grid);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(grid);
    document.fonts.ready.then(() => grid.isConnected && keepLead(grid));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // A link to a folded card opens the list.
    const reveal = () => {
      const target = document.getElementById(location.hash.slice(1));
      const card = target?.closest<HTMLElement>("[data-fold]");
      if (!target || !card || !root.current!.contains(card)) return;
      if (root.current!.hasAttribute("data-open")) return;
      settle(true, () => target.scrollIntoView({ behavior: "instant" }));
    };
    reveal();
    addEventListener("hashchange", reveal);
    return () => removeEventListener("hashchange", reveal);
  }, []);

  useEffect(() => {
    const cards = [...root.current!.querySelectorAll<HTMLElement>("[data-card]")];
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const narrow = root.current!.clientWidth < 640;
    const stops: (() => void)[] = [];
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        const card = e.target as HTMLElement;
        const delay = i * 120;
        card.style.setProperty("--delay", `${delay}ms`);
        card.dataset.tile = "in";
        const figures = [...card.querySelectorAll<HTMLElement>("[data-count]")];
        (narrow ? figures.slice(0, 1) : figures).forEach((f) => stops.push(countUp(f, delay + 150)));
        observer.unobserve(card);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    for (const card of cards) {
      const r = card.getBoundingClientRect();
      // Folded cards have no box yet and wait for their turn.
      if (r.height && r.top < innerHeight * 0.9) continue;
      card.dataset.tile = "wait";
      observer.observe(card);
    }
    return () => {
      observer.disconnect();
      stops.forEach((s) => s());
      cards.forEach((c) => delete c.dataset.tile);
    };
  }, [paused]);

  const toggle = () => {
    if (open) settle(false, () => button.current?.scrollIntoView({ block: "center", behavior: "instant" }));
    else settle(true, () => root.current!.querySelector<HTMLElement>(`[data-card="${FOLDED}"]`)?.focus({ preventScroll: true }));
  };

  return (
    <ViewContext value={show}>
      <div ref={root} id="mosaic" className="mosaic" style={style} data-folded={foldable && !open ? "" : undefined} data-open={open || undefined}>{children}</div>
      {foldable && (
        <div className="mosaic-more">
          <button ref={button} type="button" className="button button-quiet w-full" aria-expanded={open} aria-controls="mosaic" onClick={toggle}>
            {open ? "Show fewer" : `Show ${count - FOLDED} more`}
            <Icon name="chevron" className={open ? "rotate-180" : ""} />
          </button>
        </div>
      )}
      {foldable && <noscript><style>{".mosaic[data-folded] [data-fold]{display:flex}.mosaic-more{display:none}"}</style></noscript>}
      <Viewer view={view} onClose={() => setView(null)} />
    </ViewContext>
  );
}

type Clip = { id: string; url: string; title: string };

export function PlayButton({ id, url, title, label, children }: Clip & { label?: string; children?: ReactNode }) {
  const show = use(ViewContext);
  const text = label ?? (children ? null : title);
  return (
    <button type="button" className="card-play" aria-haspopup="dialog" aria-label={`${label ?? "Play video"}: ${title}`} onClick={() => show({ kind: "video", id, url, title })}>
      {children}
      <span className="play-badge"><Icon name="play" />{text && <span>{text}</span>}</span>
    </button>
  );
}

/** The clip's name under a title. It repeats the cover's action for pointers, so keyboards and screen readers meet it once. */
export function PlayCaption({ id, url, title }: Clip) {
  const show = use(ViewContext);
  return (
    <button type="button" className="card-caption" tabIndex={-1} aria-hidden="true" onClick={(e) => {
      e.currentTarget.closest(".card")?.querySelector<HTMLElement>(".card-play")?.focus({ preventScroll: true });
      show({ kind: "video", id, url, title });
    }}>
      <Icon name="play" /><span className="link-text">{title}</span>
    </button>
  );
}

/** Opens a card's details. With `at`, a line of the card itself becomes the button and the viewer opens at that highlight. */
export function MoreButton({ card, at, children }: { card: Accomplishment; at?: number; children?: ReactNode }) {
  const show = use(ViewContext);
  const open = () => show({ kind: "more", card, at });
  if (at !== undefined) return <button type="button" className="entry-line" aria-haspopup="dialog" onClick={open}>{children}</button>;
  return (
    <button type="button" className="link card-link" aria-haspopup="dialog" onClick={open}>
      <span className="link-text">{card.moreLabel ?? `More about ${card.theme}`}</span>{card.moreLabel && <span className="sr-only">: {card.theme}</span>}<Arrow dir="right" />
    </button>
  );
}

function Bars({ chart }: { chart: Chart }) {
  const max = Math.max(...chart.bars.map(([, v]) => v));
  return (
    <figure className="bars">
      <figcaption className="label">{chart.title}</figcaption>
      <ol>
        {chart.bars.map(([label, v], i) => (
          <li key={label} style={{ "--v": v / max, "--i": i } as CSSProperties}>
            <span className="sr-only">{label}: </span>
            <span>{v}</span>
            <span className="bars-bar" aria-hidden="true" />
            <span className="text-ink-3" aria-hidden="true">{label.replace(/^20(\d\d)$/, "’$1")}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

const List = ({ points }: { points?: string[] }) =>
  points?.length ? <ul className="card-points">{points.map((p) => <li key={p}>{p}</li>)}</ul> : null;

/** Screenshots of small text open full size. */
function Shot({ image }: { image: CardImage }) {
  const img = <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="(min-width: 900px) 24rem, 100vw" className="viewer-shot" data-kind={image.kind} style={{ "--ratio": (image.width / image.height).toFixed(4), "--natural": `${image.width}px`, objectPosition: image.focus } as CSSProperties} />;
  return (
    <figure>
      {image.kind === "screenshot" ? <a href={image.src} target="_blank" rel="noopener" className="block cursor-zoom-in">{img}<span className="sr-only"> (opens full size in a new tab)</span></a> : img}
      {image.credit && <figcaption className="credit">{image.credit}</figcaption>}
    </figure>
  );
}

function Part({ h, index, chosen }: { h: Highlight; index: number; chosen: boolean }) {
  const lead = index === 0;
  const images = lead ? h.more?.images ?? [] : imagesOf(h);
  const video = !lead && h.video && youtubeId(h.video.url);
  return (
    <section className="part" data-part={index} data-chosen={chosen || undefined} data-media={images.length ? "" : undefined}>
      <div className="part-copy">
        <h4 className="card-sub">{fullTitle(h)}</h4>
        {!lead && h.stats?.length ? (
          <dl className="part-stats">
            {h.stats.map((s) => <div key={s.value + s.label}><dt>{s.label}</dt><dd className="display tabular-nums">{s.value}</dd></div>)}
          </dl>
        ) : null}
        {!lead && h.text && <p className="text-ink-2">{h.text}</p>}
        {!lead && <List points={h.points} />}
        {h.more?.text && <p className="text-ink-2">{h.more.text}</p>}
        <List points={h.more?.points} />
        {h.more?.chart && <Bars chart={h.more.chart} />}
        {video && h.video && <PlayButton id={video} {...h.video} />}
        {h.link && <OutLink href={h.link.href} className="link justify-self-start text-small"><span className="link-text">{h.link.label}</span><span className="sr-only">: {fullTitle(h)}</span><Arrow dir="out" /></OutLink>}
      </div>
      {images.length > 0 && <div className="part-media" data-many={images.filter((i) => i.kind !== "screenshot").length > 1 || undefined}>{images.map((img) => <Shot key={img.src} image={img} />)}</div>}
    </section>
  );
}

function Details({ card, at }: { card: Accomplishment; at?: number }) {
  return <>
    {card.quote && <blockquote className="card-quote">“{card.quote}”</blockquote>}
    {card.highlights.map((h, i) => (i > 0 || inViewer(card, i)) && <Part key={h.title} h={h} index={i} chosen={i === at} />)}
  </>;
}

/** One shared viewer for videos and extra detail. Back closes it. */
function Viewer({ view, onClose }: { view: View | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const pressed = useRef(false);
  const open = !!view;
  const at = view?.kind === "more" ? view.at : undefined;

  useEffect(() => {
    if (!open) return;
    const d = ref.current!;
    if (!d.open) d.showModal();
    (body.current ?? d).focus();
    const el = body.current;
    const part = at === undefined ? null : el?.querySelector<HTMLElement>(`[data-part="${at}"]`);
    const hold = new AbortController();
    const settle = new ResizeObserver(() => aim());
    // Scroll so the part's heading sits where the first one would.
    function aim() {
      if (el) el.scrollTop = part ? part.offsetTop + parseFloat(getComputedStyle(part).paddingTop) - parseFloat(getComputedStyle(el).paddingTop) : 0;
    }
    aim();
    if (el && part) {
      // Stay on the part while the layout settles, until the reader moves.
      for (const child of el.children) settle.observe(child);
      for (const type of ["wheel", "touchstart", "pointerdown", "keydown"]) el.addEventListener(type, () => settle.disconnect(), { passive: true, signal: hold.signal });
    }
    sceneStore.set({ hidden: true });
    if (!history.state?.viewer) history.pushState({ viewer: true }, "");
    const back = () => d.close();
    addEventListener("popstate", back);
    return () => {
      removeEventListener("popstate", back);
      settle.disconnect();
      hold.abort();
      sceneStore.set({ hidden: false });
    };
  }, [open, at]);

  const closed = () => {
    if (history.state?.viewer) history.back();
    onClose();
  };

  return (
    <dialog ref={ref} tabIndex={-1} className="viewer" data-kind={view?.kind} aria-labelledby="viewer-title" onClose={closed}
      onPointerDown={(e) => { pressed.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (pressed.current && e.target === e.currentTarget) ref.current!.close(); }}>
      {view && (
        <div className="viewer-inner">
          <div className="viewer-bar">
            <h3 id="viewer-title" className={view.kind === "more" ? "title" : "font-medium"}>{view.kind === "more" ? view.card.theme : view.title}</h3>
            <button type="button" className="control viewer-close" aria-label="Close" onClick={() => ref.current!.close()}><Icon name="close" className="text-xl" /></button>
          </div>
          {view.kind === "video" ? (
            <div className="viewer-body">
              <iframe className="viewer-video" src={`https://www.youtube-nocookie.com/embed/${view.id}?autoplay=1&rel=0`} title={view.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              <OutLink href={view.url} className="link mt-1 text-small text-ink-2"><span className="link-text">Open on YouTube</span><Arrow dir="out" /></OutLink>
            </div>
          ) : (
            <div ref={body} className="viewer-body grid gap-10" tabIndex={0} role="region" aria-labelledby="viewer-title">
              <Details card={view.card} at={view.at} />
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
