"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { flightProgress } from "@/components/scene/store";
import { telemetry } from "@/components/scene/telemetry";
import { isQuietRoute } from "@/lib/routes";
import { MotionToggle } from "./MotionToggle";

function Readout() {
  const alt = useRef<HTMLSpanElement>(null);
  const phase = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => flightProgress.subscribe((p) => {
    const t = telemetry(p);
    if (alt.current) alt.current.textContent = t.altitude;
    if (phase.current) phase.current.textContent = t.phase;
    if (bar.current) bar.current.style.scale = `${p} 1`;
  }), []);
  const start = telemetry(0);
  return (
    <p className="label flex items-center gap-4 tabular-nums" aria-hidden="true">
      <span className="relative hidden h-px w-24 bg-line-strong sm:block"><span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-ink" /></span>
      <span className="w-16"><span ref={alt}>{start.altitude}</span> km</span>
      <span ref={phase} className="text-ink">{start.phase}</span>
    </p>
  );
}

export function Telemetry() {
  const path = usePathname();
  if (isQuietRoute(path)) return null;
  const flight = path === "/";
  const known = flight || path === "/background";
  return (
    <div className={`telemetry ${flight ? "" : "max-md:hidden"}`} data-telemetry>
      <div className="shell flex min-h-14 items-center justify-between gap-4">
        {flight ? <Readout /> : !known ? <p className="label truncate" aria-hidden="true">No signal · {decodeSafe(path)}</p> : <span />}
        <MotionToggle className="max-md:hidden" />
      </div>
    </div>
  );
}

function decodeSafe(path: string) {
  try { return decodeURIComponent(path); } catch { return path; }
}
