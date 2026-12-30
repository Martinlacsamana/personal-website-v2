"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { beat } from "@/components/scene/phases";
import { useScene } from "@/components/scene/useScene";

/** Slots of scroll a passage takes to arrive or leave. */
const FADE = 0.22;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/**
 * Holds each passage still in the upper part of the screen while the planet passes beneath,
 * dissolving one into the next. Without motion, or when a passage is too tall to fit,
 * the passages stay in normal flow.
 */
/** `marks` are [slot, beat] pairs placed along the track while staged. */
export function Theater({ children, marks }: { children: ReactNode; marks: [number, number][] }) {
  const root = useRef<HTMLDivElement>(null);
  const paused = useScene((s) => s.paused);

  useEffect(() => {
    const el = root.current!;
    const stage = el.firstElementChild as HTMLElement;
    const passages = [...stage.children] as HTMLElement[];
    let raf = 0;

    const reset = () => {
      delete el.dataset.staged;
      el.style.removeProperty("--slots");
      for (const p of passages) {
        p.style.removeProperty("--in");
        p.style.removeProperty("--drift");
        p.style.removeProperty("--cue");
        delete p.dataset.off;
        p.querySelectorAll<HTMLElement>("[data-step], [data-turn]").forEach((s) => s.style.removeProperty("--step"));
      }
    };
    if (paused) return reset();

    const slots = passages.map((p) => Number(p.dataset.slots ?? 1));
    const total = slots.reduce((a, b) => a + b, 0);
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const at = clamp(-r.top / Math.max(1, r.height - stage.offsetHeight)) * total;
      let start = 0;
      passages.forEach((p, i) => {
        const len = slots[i], t = at - start;
        start += len;
        const enter = i === 0 ? 1 : clamp(t / FADE);
        const leave = i === passages.length - 1 ? 0 : clamp((t - (len - FADE)) / FADE);
        const shown = enter * (1 - leave);
        p.style.setProperty("--in", shown.toFixed(3));
        p.style.setProperty("--drift", ((1 - enter) - leave).toFixed(3));
        p.toggleAttribute("data-off", shown <= 0);
        if ("cue" in p.dataset) p.style.setProperty("--cue", clamp((t - FADE) / (len - FADE * 1.5)).toFixed(3));
        const steps = p.querySelectorAll<HTMLElement>("[data-step]");
        // Paragraphs that share one spot on small screens take turns.
        const turns = p.querySelectorAll<HTMLElement>("[data-turn]");
        const span = (len - FADE * 2) / Math.max(1, turns.length);
        turns.forEach((s, k) => {
          const u = (t - FADE - k * span) / span;
          const on = (k === 0 ? 1 : clamp(u / 0.2)) * (k === turns.length - 1 ? 1 : clamp((1 - u) / 0.2));
          s.style.setProperty("--step", on.toFixed(3));
        });
        steps.forEach((s, k) => s.style.setProperty("--step", clamp((t - FADE / 2 - (k * (len - FADE * 2)) / steps.length) / FADE).toFixed(3)));
      });
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(update);
    };
    const fit = () => {
      el.style.setProperty("--slots", String(total));
      el.style.setProperty("--foot", `${document.querySelector("footer")?.offsetHeight ?? 0}px`);
      el.dataset.staged = "";
      const room = stage.clientHeight * 0.72;
      if (innerHeight < 560 || passages.some((p) => p.offsetHeight > room)) {
        reset();
        return;
      }
      update();
    };
    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", fit);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", fit);
      reset();
    };
  }, [paused]);

  return (
    <div ref={root} className="theater">
      <div className="theater-stage">{children}</div>
      {marks.map(([slot, at]) => <span key={at} className="theater-mark" style={{ "--slot": slot } as CSSProperties} {...beat(at)} aria-hidden="true" />)}
    </div>
  );
}
