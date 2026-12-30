"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flightProgress, sceneStore } from "@/components/scene/store";
import { telemetry } from "@/components/scene/telemetry";
import { Media } from "@/components/ui/Media";
import type { WorkImage } from "@/content/types";

export type Stop = { id: string; company: string; year: number; image?: WorkImage; href?: string; live: boolean };

const two = (n: number) => String(n).padStart(2, "0");

/** Roles scroll past a pinned stage that shows each one in turn, beside a reading of the flight. */
export function ExperienceStage({ stops, children }: { stops: Stop[]; children: ReactNode }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const alt = useRef<HTMLSpanElement>(null);
  const last = Math.max(1, stops.length - 1);

  useEffect(() => {
    const el = root.current!;
    const entries = stops.map((s) => document.getElementById(s.id)!);
    let raf = 0;
    const update = () => {
      raf = 0;
      const tops = entries.map((e) => e.getBoundingClientRect().top);
      const mark = innerHeight * 0.5;
      let idx = 0;
      tops.forEach((t, i) => { if (t <= mark) idx = i; });
      setActive(idx);
      setHeld(el.getBoundingClientRect().bottom > innerHeight * 0.6);
      entries.forEach((e, i) => e.toggleAttribute("data-active", i === idx));
      const next = tops[idx + 1];
      const within = next === undefined ? 0 : Math.min(1, Math.max(0, (mark - tops[idx]) / (next - tops[idx])));
      el.style.setProperty("--climb", ((idx + within) / last).toFixed(4));
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [stops, last]);

  useEffect(() => flightProgress.subscribe((p) => {
    const { altitude } = telemetry(p);
    if (alt.current && alt.current.textContent !== altitude) alt.current.textContent = altitude;
  }), []);

  const stop = stops[active];
  useEffect(() => {
    if (!stop.live || !held) return;
    sceneStore.set({ dock: view.current });
    return () => sceneStore.set({ dock: null });
  }, [stop.live, held]);

  return (
    <div ref={root} className="climb">
      <ol className="climb-list">{children}</ol>
      <div className="climb-stage">
        <div ref={view} className="climb-view">
          {stop.live && <p className="climb-year" aria-hidden="true">Now</p>}
          {stops.map((s, i) => (
            <div key={s.id} className="climb-slide" data-state={i === active ? "on" : i < active ? "past" : "next"} aria-hidden={i !== active || s.live}>
              {s.live ? <span className="climb-reticle" /> : <Media image={s.image} href={s.href} toned sizes="(min-width: 1100px) 34vw, 1px" className="size-full" />}
            </div>
          ))}
        </div>
        <p className="label mt-5 flex justify-between tabular-nums" aria-hidden="true">
          <span><span className="text-ink">{two(active + 1)}</span> / {two(stops.length)}<span className="ml-4 text-ink-2">{stop.company}</span></span>
          <span className="whitespace-nowrap"><span ref={alt} className="text-ink">110</span> km</span>
        </p>
        {stops.length > 1 && (
          <nav aria-label="Roles" className="mt-1">
            <div className="relative mx-2.5">
              <span className="absolute inset-x-0 top-5 h-px bg-line-strong" aria-hidden="true">
                <span className="climb-fill absolute inset-0 origin-left bg-accent" />
              </span>
              <ol className="relative h-14">
                {stops.map((s, n) => (
                  <li key={s.id} className="absolute top-0 -translate-x-1/2" style={{ left: `${(n / last) * 100}%` }}>
                    <a href={`#${s.id}`} aria-current={active === n ? "location" : undefined} title={s.company}
                      className="group/stop flex w-10 flex-col items-center">
                      <span className="grid size-10 place-items-center">
                        <span className={`block size-2 rounded-full transition-[scale,background-color] duration-200 group-hover/stop:scale-150 ${n <= active ? "bg-accent" : "bg-ink-3"} ${n === active ? "scale-150 shadow-[0_0_12px_var(--color-accent)]" : ""}`} />
                      </span>
                      <span className="sr-only">{s.company}, {s.year}</span>
                      {stops.length <= 8 && (n === 0 || stops[n - 1].year !== s.year) && (
                        <span aria-hidden="true" className={`-mt-2 font-mono text-label tabular-nums ${n === active ? "text-ink" : "text-ink-3"}`}>{s.year}</span>
                      )}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
