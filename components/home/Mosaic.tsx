"use client";
import Image from "next/image";
import { createContext, use, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useAudio } from "@/components/layout/AudioProvider";
import { useScene } from "@/components/scene/useScene";
import { Arrow, Icon } from "@/components/ui/Icon";
import { OutLink } from "@/components/ui/OutLink";
import type { Accomplishment, CardImage, Chart } from "@/content/accomplishments";
import { FOLDED } from "@/lib/mosaic";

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
  let raf = 0;
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 800));
    el.textContent = t < 1 ? pre + format.format(target * (1 - Math.pow(1 - t, 3))) + post : final;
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

type View = { kind: "video"; id: string; url: string; title: string } | { kind: "more"; card: Accomplishment };
const ViewContext = createContext<(v: View) => void>(() => {});


/** Brings cards in as they scroll into view, folds long lists on phones, and hosts the shared viewer. */
export function Mosaic({ count, style, children }: { count: number; style: CSSProperties; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const foldable = count > FOLDED + 1;
  const paused = useScene((s) => s.paused);
  const { pause } = useAudio();

  const show = (v: View) => {
    if (v.kind === "video") pause();
    setView(v);
  };

  useEffect(() => {
    // A link to a folded card opens the list.
    const reveal = () => {
      const target = document.getElementById(location.hash.slice(1));
      const card = target?.closest<HTMLElement>("[data-fold]");
      if (!card || !root.current!.contains(card)) return;
      setOpen(true);
      requestAnimationFrame(() => target!.scrollIntoView());
    };
    reveal();
    addEventListener("hashchange", reveal);
    return () => removeEventListener("hashchange", reveal);
  }, []);

  useEffect(() => {
    const cards = [...root.current!.querySelectorAll<HTMLElement>("[data-card]")];
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stops: (() => void)[] = [];
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        const card = e.target as HTMLElement;
        const delay = i * 120;
        card.style.setProperty("--delay", `${delay}ms`);
        card.dataset.tile = "in";
        card.querySelectorAll<HTMLElement>("[data-count]").forEach((f) => stops.push(countUp(f, delay + 150)));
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
    setOpen(!open);
    if (open) root.current!.closest("section")?.scrollIntoView();
    else requestAnimationFrame(() => root.current!.querySelector<HTMLElement>(`[data-card="${FOLDED}"]`)?.focus({ preventScroll: true }));
  };

  return (
    <ViewContext value={show}>
      <div ref={root} id="mosaic" className="mosaic" style={style} data-folded={foldable && !open ? "" : undefined}>{children}</div>
      {foldable && (
        <div className="mosaic-more">
          <button type="button" className="button button-quiet w-full" aria-expanded={open} aria-controls="mosaic" onClick={toggle}>
            {open ? "Show fewer" : `Show ${count - FOLDED} more`}
            <Icon name="chevron" className={open ? "rotate-180" : ""} />
          </button>
        </div>
      )}
      <Viewer view={view} onClose={() => setView(null)} />
    </ViewContext>
  );
}

export function PlayButton({ id, url, title, children }: { id: string; url: string; title: string; children?: ReactNode }) {
  const show = use(ViewContext);
  return (
    <button type="button" className="card-play" aria-haspopup="dialog" aria-label={`Play video: ${title}`} onClick={() => show({ kind: "video", id, url, title })}>
      {children}
      <span className="play-badge"><Icon name="play" /><span>{title}</span></span>
    </button>
  );
}

export function MoreButton({ card }: { card: Accomplishment }) {
  const show = use(ViewContext);
  return (
    <button type="button" className="link card-link" aria-haspopup="dialog" onClick={() => show({ kind: "more", card })}>
      <span className="link-text">{card.moreLabel ?? "See more"}</span>{!card.moreLabel && <span className="sr-only">: {card.theme}</span>}<Arrow dir="right" />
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

const Shot = ({ image }: { image: CardImage }) => (
  <figure>
    <Image src={image.src} alt={image.alt} width={image.width} height={image.height} sizes="(min-width: 640px) 36rem, 100vw" className="viewer-shot" />
    {image.credit && <figcaption className="credit">{image.credit}</figcaption>}
  </figure>
);

/** One shared viewer for videos and extra detail. */
function Viewer({ view, onClose }: { view: View | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (view && !d.open) { d.showModal(); d.focus(); }
  }, [view]);

  return (
    <dialog ref={ref} tabIndex={-1} className="viewer" data-kind={view?.kind} aria-labelledby="viewer-title" onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) ref.current!.close(); }}>
      {view && (
        <div className="viewer-inner">
          <div className="viewer-bar">
            <h3 id="viewer-title" className={view.kind === "more" ? "title" : "font-medium"}>{view.kind === "more" ? view.card.theme : view.title}</h3>
            <button type="button" className="control" aria-label="Close" onClick={() => ref.current!.close()}><Icon name="close" className="text-xl" /></button>
          </div>
          {view.kind === "video" ? (
            <div className="viewer-body">
              <iframe className="viewer-video" src={`https://www.youtube-nocookie.com/embed/${view.id}?autoplay=1&rel=0`} title={view.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
              <OutLink href={view.url} className="link mt-1 text-small text-ink-2"><span className="link-text">Open on YouTube</span><Arrow dir="out" /></OutLink>
            </div>
          ) : (
            <div className="viewer-body grid gap-10" tabIndex={0} role="region" aria-labelledby="viewer-title">
              {view.card.highlights.filter((h) => h.more).sort((a, b) => Number(!!b.more!.chart) - Number(!!a.more!.chart)).map((h) => (
                <section key={h.title} className="grid gap-4">
                  <h4 className="card-sub">{h.stats?.[0] && !h.stats[0].label ? `${h.stats[0].value} ${h.title}` : h.title}</h4>
                  {h.more!.text && <p className="text-ink-2">{h.more!.text}</p>}
                  {h.more!.points && <ul className="card-points">{h.more!.points.map((p) => <li key={p}>{p}</li>)}</ul>}
                  {h.more!.chart && <Bars chart={h.more!.chart} />}
                  {h.more!.images?.map((img) => <Shot key={img.src} image={img} />)}
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
