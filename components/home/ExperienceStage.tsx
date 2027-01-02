"use client";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type TouchEvent } from "react";
import { sceneStore } from "@/components/scene/store";
import { useScene } from "@/components/scene/useScene";
import { Icon } from "@/components/ui/Icon";
import { ScrollCue } from "@/components/ui/ScrollCue";

/** Without a `picture`, the stop opens onto the live flight. */
export type Stop = { id: string; company: string; year: number; current: boolean; picture?: ReactNode; detail: ReactNode };

const two = (n: number) => String(n).padStart(2, "0");

/** Height along the path, 1 at the bottom and 0 at the top: a climb that levels off toward orbit. */
const drop = (t: number) => 1 - (1 - (1 - t) ** 1.8);
const CURVE = Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${(i / 60) * 1200} ${(drop(i / 60) * 100).toFixed(2)}`).join("");

const calm = () => sceneStore.get().paused || matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Invites the ship into the opening beside the current role while the roles are on screen.
 * For past roles the scene stands the ship back on its own, reading `data-role`, `data-on`, and `data-current`.
 */
function Berth({ on }: { on: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!on) return;
    const el = ref.current!;
    const observer = new IntersectionObserver(([e]) => sceneStore.set({ dock: e.intersectionRatio >= 0.5 ? el : null }), { threshold: [0, 0.5] });
    observer.observe(el.parentElement!);
    return () => {
      observer.disconnect();
      sceneStore.set({ dock: null });
    };
  }, [on]);
  return <span ref={ref} className="path-berth" aria-hidden="true" />;
}

/** The whole career on one rising path. Picking a stop opens that role beneath it. */
export function ExperienceStage({ stops }: { stops: Stop[] }) {
  const count = stops.length;
  const last = Math.max(1, count - 1);
  const [{ active, dir }, setState] = useState({ active: count - 1, dir: 0 });
  const rail = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const fallback = useScene((s) => s.status === "fallback");

  const select = (i: number) => {
    if (i < 0 || i >= count) return;
    setState((s) => (s.active === i ? s : { active: i, dir: Math.sign(i - s.active) }));
  };

  // A link to a role's anchor opens it.
  useEffect(() => {
    const open = (hash: string) => {
      const i = stops.findIndex((s) => `#${s.id}` === hash);
      if (i >= 0) setState((s) => (s.active === i ? s : { active: i, dir: 0 }));
    };
    const onHash = () => open(location.hash);
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href^="#"]');
      if (link) open(link.getAttribute("href")!);
    };
    onHash();
    addEventListener("hashchange", onHash);
    document.addEventListener("click", onClick);
    return () => {
      removeEventListener("hashchange", onHash);
      document.removeEventListener("click", onClick);
    };
  }, [stops]);

  // When the path scrolls sideways, bring the chosen stop into view and fade the edges that hide more.
  useEffect(() => {
    const el = rail.current;
    const stop = el?.querySelectorAll<HTMLElement>("[role=tab]")[active];
    if (!el || !stop) return;
    const edges = () => {
      const max = el.scrollWidth - el.clientWidth;
      el.toggleAttribute("data-before", el.scrollLeft > 4);
      el.toggleAttribute("data-after", el.scrollLeft < max - 4);
    };
    const follow = (smooth: boolean) => {
      if (el.scrollWidth > el.clientWidth) {
        el.scrollTo({ left: stop.offsetLeft - (el.clientWidth - stop.offsetWidth) / 2, behavior: smooth && !calm() ? "smooth" : "instant" });
      }
      edges();
    };
    follow(dir !== 0);
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      follow(false);
    });
    observer.observe(el);
    el.addEventListener("scroll", edges, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", edges);
    };
  }, [active, dir]);

  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: count - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const next = (to + count) % count;
    select(next);
    rail.current?.querySelectorAll<HTMLElement>("[role=tab]")[next].focus({ preventScroll: true });
  };

  const onTouchStart = (e: TouchEvent) => {
    touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 2 && !getSelection()?.toString()) select(active + (dx < 0 ? 1 : -1));
  };

  const many = count > 1;
  return (
    <div className="flightpath" data-fallback={fallback || undefined}>
      <ScrollCue from={0} to={0.35} settle={1.4} />
      {stops.map((s) => <span key={s.id} id={s.id} className="absolute top-0" />)}
      {many && (
        <div className="path-nav">
          <div ref={rail} className="path-rail">
            <div role="tablist" aria-label="Roles" className="path" style={{ "--n": count, "--at": active / last } as CSSProperties} onKeyDown={onKey}>
              <span className="path-line" aria-hidden="true">
                <svg viewBox="0 0 1200 100" preserveAspectRatio="none"><path d={CURVE} /></svg>
                <span className="path-flown"><svg viewBox="0 0 1200 100" preserveAspectRatio="none"><path d={CURVE} /></svg></span>
              </span>
              {stops.map((s, i) => (
                <button key={s.id} type="button" role="tab" id={`${s.id}-tab`} aria-selected={i === active} aria-controls={`${s.id}-panel`}
                  tabIndex={i === active ? 0 : -1} data-flown={i <= active || undefined} className="path-stop"
                  style={{ "--y": drop(i / last).toFixed(4) } as CSSProperties} onClick={() => select(i)}>
                  <span className="path-dot" aria-hidden="true" />
                  <span className="label path-year">{s.current ? "Now" : s.year}</span>
                  <span className="path-name">{s.company}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="path-steps">
            <p className="label tabular-nums" aria-live="polite">
              <span className="text-ink">{two(active + 1)}</span> / {two(count)}<span className="sr-only">, {stops[active].company}</span>
            </p>
            <div className="flex gap-1.5">
              <button type="button" className="control path-step" aria-label="Earlier role" aria-disabled={active === 0} onClick={() => select(active - 1)}><Icon name="right" className="rotate-180" /></button>
              <button type="button" className="control path-step" aria-label="Later role" aria-disabled={active === count - 1} onClick={() => select(active + 1)}><Icon name="right" /></button>
            </div>
          </div>
        </div>
      )}
      <div className="path-stage">
        {!fallback && <Berth on={!stops[active].picture} />}
        <div className="path-panels" style={{ "--dir": dir } as CSSProperties} data-moved={dir !== 0 || undefined} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {stops.map((s, i) => (
            <div key={s.id} id={`${s.id}-panel`} data-role="" data-current={s.current || undefined} data-open={!s.picture || undefined}
              role={many ? "tabpanel" : undefined} aria-labelledby={many ? `${s.id}-tab` : undefined}
              inert={i !== active} data-on={i === active || undefined} className="path-panel">
              {s.picture ?? (fallback ? null : <div className="path-view" aria-hidden="true" />)}
              {s.detail}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
