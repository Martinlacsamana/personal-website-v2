"use client";
import { createContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { beat } from "@/components/scene/phases";
import { sceneStore } from "@/components/scene/store";
import { useScene } from "@/components/scene/useScene";

/** Share of the screen height kept free for the planet beneath the passages. */
const PLANET = 0.24;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

/** False while staged photos wait, so hidden ones don't load ahead of the scene. */
export const PhotosReady = createContext(true);

/**
 * Holds each passage still in the upper part of the screen while the planet passes beneath,
 * dissolving one into the next. Without motion, or when a passage is too tall to fit,
 * the passages stay in normal flow. `marks` are [slot, beat] pairs placed along the track while staged.
 */
export function Theater({ children, marks }: { children: ReactNode; marks: [number, number][] }) {
  const root = useRef<HTMLDivElement>(null);
  const paused = useScene((s) => s.paused);
  const current = useRef(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const check = () => {
      if (scrollY > 0 || sceneStore.get().status !== "loading") setReady(true);
    };
    check();
    const stop = sceneStore.subscribe(check);
    addEventListener("scroll", check, { passive: true });
    return () => {
      stop();
      removeEventListener("scroll", check);
    };
  }, []);

  useEffect(() => {
    const el = root.current!;
    const stage = el.firstElementChild as HTMLElement;
    const passages = [...stage.children] as HTMLElement[];
    const slots = passages.map((p) => Number(p.dataset.slots ?? 1));
    const total = slots.reduce((a, b) => a + b, 0);
    const starts = slots.map((_, i) => slots.slice(0, i).reduce((a, b) => a + b, 0));
    let raf = 0, staged = "staged" in el.dataset, turning = false, goal: number | null = null;

    const perSlot = () => Math.max(1, el.offsetHeight - stage.offsetHeight) / total;
    const origin = () => el.getBoundingClientRect().top + scrollY;
    const turnsOf = (p: HTMLElement) => (turning ? [...p.querySelectorAll<HTMLElement>("[data-turn]")] : []);
    /** Resting points in slots: one per passage, or one per paragraph where paragraphs take turns. The last is the end of the track. */
    const stops = () => passages.flatMap((p, i) => {
      const n = Math.max(1, turnsOf(p).length), span = slots[i] / n;
      return Array.from({ length: n }, (_, k) => ({ from: starts[i] + k * span, at: i === 0 ? 0 : i === passages.length - 1 && k === n - 1 ? total : starts[i] + (k + 0.5) * span }));
    });
    const state = (i: number, now: number) => (i === now ? "on" : i < now ? "past" : "next");

    const reset = () => {
      staged = false;
      delete el.dataset.staged;
      delete el.dataset.turning;
      el.style.removeProperty("--slots");
      for (const p of passages) {
        p.style.removeProperty("--cue");
        p.style.removeProperty("--top");
        delete p.dataset.state;
        p.querySelectorAll<HTMLElement>("[data-turn]").forEach((s) => delete s.dataset.state);
      }
    };

    const update = () => {
      raf = 0;
      if (!staged) {
        current.current = Math.max(0, passages.findLastIndex((p) => p.getBoundingClientRect().top <= innerHeight * 0.4));
        return;
      }
      const at = clamp((scrollY - origin()) / (perSlot() * total)) * total;
      const now = Math.max(0, starts.findLastIndex((s) => at >= s));
      current.current = now;
      passages.forEach((p, i) => {
        p.dataset.state = state(i, now);
        const t = (at - starts[i]) / slots[i];
        if ("cue" in p.dataset) p.style.setProperty("--cue", clamp(t / 0.8).toFixed(3));
        const turns = turnsOf(p);
        const on = Math.min(turns.length - 1, Math.max(0, Math.floor(t * turns.length)));
        turns.forEach((s, k) => (s.dataset.state = state(k, on)));
      });
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(update);
    };

    const layout = () => {
      if (paused) return reset();
      el.style.setProperty("--slots", String(total));
      el.style.setProperty("--foot", `${document.querySelector("footer")?.offsetHeight ?? 0}px`);
      el.dataset.staged = "";
      const head = document.querySelector("header")?.offsetHeight ?? 72;
      const room = stage.clientHeight * (1 - PLANET) - head;
      const fits = () => passages.every((p) => p.offsetHeight <= room);
      // Paragraphs share the screen where they fit and take turns where they don't.
      delete el.dataset.turning;
      if (innerHeight >= 560 && !fits()) el.dataset.turning = "";
      if (innerHeight < 560 || !fits()) return reset();
      staged = true;
      for (const p of passages) p.style.setProperty("--top", `${Math.round(head + (room - p.offsetHeight) / 2)}px`);
      const turn = el.querySelector("[data-turn]");
      turning = !!turn && getComputedStyle(turn.parentElement!).display === "grid";
      if (!turning) el.querySelectorAll<HTMLElement>("[data-turn]").forEach((s) => delete s.dataset.state);
    };

    /** Lays the passages out again, keeping the one being read on screen if the layout changes. */
    const fit = () => {
      const before = staged, keep = current.current, scrolled = scrollY > 0;
      layout();
      // Passages hidden on arrival start hidden, without fading out first.
      const fresh = staged && !before;
      if (fresh) el.dataset.fresh = "";
      if (before !== staged && scrolled && (keep > 0 || "settled" in el.dataset)) {
        const top = keep === 0 ? 0 : staged ? origin() + (starts[keep] + slots[keep] * 0.3) * perSlot() : passages[keep].getBoundingClientRect().top + scrollY;
        scrollTo({ top, behavior: "instant" });
      }
      el.dataset.settled = "";
      update();
      if (fresh) {
        void getComputedStyle(passages[passages.length - 1]).opacity;
        delete el.dataset.fresh;
      }
    };

    const onKey = (e: KeyboardEvent) => {
      if (!staged || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable], [role=menu], dialog")) return;
      if (e.key === " " && target.closest("button, a, summary")) return;
      const dir = e.key === "PageDown" || (e.key === " " && !e.shiftKey) ? 1 : e.key === "PageUp" || e.key === " " ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      const list = stops();
      const at = (scrollY - origin()) / perSlot();
      const from = goal ?? Math.max(0, list.findLastIndex((s) => at >= s.from - 0.01));
      goal = Math.min(list.length - 1, Math.max(0, from + dir));
      const top = goal === list.length - 1 ? document.documentElement.scrollHeight - innerHeight : origin() + list[goal].at * perSlot();
      if (goal === from && (top - scrollY) * dir <= 0) return;
      scrollTo({ top, behavior: "smooth" });
    };
    const release = () => { goal = null; };

    fit();
    let live = true;
    document.fonts?.ready.then(() => live && fit());
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("scrollend", release);
    addEventListener("wheel", release, { passive: true });
    addEventListener("touchstart", release, { passive: true });
    addEventListener("resize", fit);
    addEventListener("keydown", onKey);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("scrollend", release);
      removeEventListener("wheel", release);
      removeEventListener("touchstart", release);
      removeEventListener("resize", fit);
      removeEventListener("keydown", onKey);
    };
  }, [paused]);

  return (
    <PhotosReady value={ready || paused}>
      <div ref={root} className="theater">
        <div className="theater-stage">{children}</div>
        {marks.map(([slot, at]) => <span key={at} className="theater-mark" style={{ "--slot": slot } as CSSProperties} {...beat(at)} aria-hidden="true" />)}
      </div>
    </PhotosReady>
  );
}
