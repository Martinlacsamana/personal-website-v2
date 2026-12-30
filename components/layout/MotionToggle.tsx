"use client";
import { Icon } from "@/components/ui/Icon";
import { setMotionPaused } from "@/components/scene/store";
import { useScene } from "@/components/scene/useScene";

export function MotionToggle({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  const paused = useScene((s) => s.paused);
  const status = useScene((s) => s.status);
  const label = paused ? "Play motion" : "Pause motion";
  return (
    <button type="button" className={`control ${className}`} disabled={status !== "live"}
      title={status === "fallback" ? "Motion isn’t available in this browser" : compact ? label : undefined}
      aria-label={compact ? label : undefined}
      onClick={() => setMotionPaused(!paused)}>
      <Icon name={paused ? "still" : "motion"} className="text-base" />
      {compact ? <span className="max-lg:hidden">Motion</span> : label}
    </button>
  );
}
