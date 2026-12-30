"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LANE_MIN_WIDTH } from "@/components/scene/phases";
import { flightProgress } from "@/components/scene/store";
import { telemetry } from "@/components/scene/telemetry";

/** True while the readout would sit over page content, repeat the one beside the roles, or crowd the closing shot. */
function useReadoutHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const narrow = innerWidth < LANE_MIN_WIDTH;
      const stage = document.querySelector(".climb")?.getBoundingClientRect();
      const repeated = !!stage && stage.top < innerHeight * 0.6 && stage.bottom > innerHeight * 0.5;
      const finale = document.getElementById("contact")?.getBoundingClientRect().top ?? Infinity;
      const across = [...document.querySelectorAll("[data-wide]")].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top < innerHeight && r.bottom > innerHeight * 0.8;
      });
      setHidden(repeated || across || finale < innerHeight * 0.8 || (narrow && scrollY > innerHeight * 0.3));
    };
    const onScroll = () => { raf ||= requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); };
  }, []);
  return hidden;
}

function Readout() {
  const hidden = useReadoutHidden();
  const alt = useRef<HTMLSpanElement>(null);
  const phase = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => flightProgress.subscribe((p) => {
    const t = telemetry(p);
    if (alt.current && alt.current.textContent !== t.altitude) alt.current.textContent = t.altitude;
    if (phase.current && phase.current.textContent !== t.phase) phase.current.textContent = t.phase;
    if (bar.current) bar.current.style.scale = `${p} 1`;
  }), []);
  const start = telemetry(0);
  return (
    <p className="readout label tabular-nums" data-hidden={hidden} aria-hidden="true">
      <span className="readout-bar"><span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-ink" /></span>
      <span><span ref={alt} className="text-ink">{start.altitude}</span> km</span>
      <span ref={phase} className="text-ink-2">{start.phase}</span>
    </p>
  );
}

export function Telemetry() {
  if (usePathname() !== "/") return null;
  return (
    <div className="telemetry">
      <div className="shell"><Readout /></div>
    </div>
  );
}
