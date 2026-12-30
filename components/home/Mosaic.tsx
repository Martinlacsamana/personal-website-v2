"use client";
import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useScene } from "@/components/scene/useScene";
import { Icon } from "@/components/ui/Icon";

const FIGURE = /^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/;

/** Counts a figure such as "84,000+" up to its value. Anything else is left alone. */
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
    const t = Math.min(1, Math.max(0, (now - start) / 1400));
    el.textContent = t < 1 ? pre + format.format(target * (1 - Math.pow(1 - t, 4))) + post : final;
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
  return (
    <span className="figure">
      <span className="invisible" aria-hidden="true">{value}</span>
      <span data-count={value} aria-hidden="true">{value}</span>
      <span className="sr-only">{value}</span>
    </span>
  );
}

/** Tiles shown on phones before "Show more". Matches `.feats[data-folded]` in globals.css. */
const FOLDED = 4;

/** Brings tiles in as they scroll into view and lets them lean gently toward the pointer. Phones fold long lists. */
export function Mosaic({ count, children }: { count: number; children: ReactNode }) {
  const root = useRef<HTMLUListElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const foldable = count > FOLDED + 1;

  useEffect(() => {
    // A link to a folded tile opens the list.
    const reveal = () => {
      const target = document.getElementById(location.hash.slice(1));
      const index = target ? [...root.current!.children].indexOf(target) : -1;
      if (index < FOLDED) return;
      setOpen(true);
      requestAnimationFrame(() => target!.scrollIntoView());
    };
    reveal();
    addEventListener("hashchange", reveal);
    return () => removeEventListener("hashchange", reveal);
  }, []);

  const toggle = () => {
    setOpen(!open);
    if (open) root.current!.closest("section")?.scrollIntoView();
    else requestAnimationFrame(() => (root.current!.children[FOLDED] as HTMLElement).focus({ preventScroll: true }));
  };
  const paused = useScene((s) => s.paused);

  useEffect(() => {
    const tiles = [...root.current!.children] as HTMLElement[];
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stops: (() => void)[] = [];
    const observer = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => {
        const tile = e.target as HTMLElement;
        const delay = i * 110;
        tile.style.setProperty("--delay", `${delay}ms`);
        tile.dataset.tile = "in";
        tile.querySelectorAll<HTMLElement>("[data-count]").forEach((f) => stops.push(countUp(f, delay + 150)));
        observer.unobserve(tile);
      });
    }, { rootMargin: "0px 0px -10% 0px" });
    for (const tile of tiles) {
      if (tile.getBoundingClientRect().top < innerHeight * 0.9) continue;
      tile.dataset.tile = "wait";
      observer.observe(tile);
    }
    return () => {
      observer.disconnect();
      stops.forEach((s) => s());
      tiles.forEach((t) => delete t.dataset.tile);
    };
  }, [paused]);

  const lean = (e: PointerEvent<HTMLUListElement>) => {
    if (paused || e.pointerType !== "mouse") return;
    const tile = (e.target as Element).closest<HTMLElement>(".feat");
    if (!tile) return;
    const r = tile.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    tile.style.setProperty("--mx", x.toFixed(3));
    tile.style.setProperty("--my", y.toFixed(3));
  };

  return <>
    <ul ref={root} id={id} className="feats" data-folded={foldable && !open ? "" : undefined} onPointerMove={lean}>{children}</ul>
    {foldable && (
      <div className="feats-more">
        <button type="button" className="button button-quiet w-full" aria-expanded={open} aria-controls={id} onClick={toggle}>
          {open ? "Show fewer" : `Show ${count - FOLDED} more`}
          <Icon name="chevron" className={open ? "rotate-180" : ""} />
        </button>
      </div>
    )}
  </>;
}

/** A YouTube player that loads only once asked for. */
export function VideoEmbed({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="feat-video">
      {playing ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
          {children}
          <span className="feat-play"><Icon name="play" /></span>
        </button>
      )}
    </div>
  );
}
