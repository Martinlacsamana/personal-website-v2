"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LANE_MIN_WIDTH } from "@/components/scene/phases";
import { flightProgress } from "@/components/scene/store";
import { telemetry } from "@/components/scene/telemetry";
import { MotionToggle } from "./MotionToggle";

/** True while the readout would sit over page content or the closing shot. */
function useReadoutHidden() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const narrow = innerWidth < LANE_MIN_WIDTH;
      setHidden(scrollY > max - innerHeight * 0.4 || (narrow && scrollY > innerHeight * 0.3));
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
    <p className="readout chip label flex items-center gap-4 tabular-nums" data-hidden={hidden} aria-hidden="true">
      <span className="relative hidden h-px w-16 bg-line-strong sm:block"><span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-ink" /></span>
      <span className="w-16"><span ref={alt}>{start.altitude}</span> km</span>
      <span ref={phase} className="text-ink">{start.phase}</span>
    </p>
  );
}

export function Telemetry() {
  if (usePathname() !== "/") return null;
  return (
    <div className="telemetry">
      <div className="shell flex min-h-14 items-center justify-between gap-4 lane:justify-end lane:gap-3">
        <Readout />
        <MotionToggle className="max-md:hidden" />
      </div>
    </div>
  );
}
