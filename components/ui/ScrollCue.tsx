"use client";
import { useEffect, useRef } from "react";
import { useScene } from "@/components/scene/useScene";

/**
 * Writes how far the reader has moved through the parent section into `--cue` (0..1).
 * A pinned section runs over its hold; any other runs as it crosses the screen.
 * With `settle`, the cue also finishes on its own over that many seconds once the section is in view.
 * Without motion the variable stays unset and the styles rest in their finished state.
 */
export function ScrollCue({ from = 0, to = 1, settle }: { from?: number; to?: number; settle?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const paused = useScene((s) => s.paused);

  useEffect(() => {
    const el = ref.current!.parentElement!;
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, since = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const pinned = !!el.querySelector(":scope > .pin-track")?.getClientRects().length;
      const t = pinned ? (innerHeight * 0.35 - r.top) / (r.height - innerHeight * 0.65) : (innerHeight * 0.9 - r.top) / (r.height * 0.8);
      let cue = Math.min(1, Math.max(0, (t - from) / (to - from)));
      if (settle) {
        if (!since && r.top < innerHeight * (pinned ? 0.2 : 0.6)) since = performance.now();
        if (since) cue = Math.max(cue, Math.min(1, (performance.now() - since) / (settle * 1000)));
        if (since && cue < 1) onScroll();
      }
      el.style.setProperty("--cue", cue.toFixed(3));
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      el.style.removeProperty("--cue");
    };
  }, [paused, from, to, settle]);

  return <span ref={ref} hidden />;
}
