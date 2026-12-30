"use client";
import { Icon } from "@/components/ui/Icon";
import { setMotionPaused } from "@/components/scene/store";
import { useScene } from "@/components/scene/useScene";

export function MotionToggle({ className = "" }: { className?: string }) {
  const paused = useScene((s) => s.paused);
  const status = useScene((s) => s.status);
  return (
    <button type="button" className={`control ${className}`} disabled={status !== "live"}
      title={status === "fallback" ? "Motion isn’t available in this browser" : undefined}
      onClick={() => setMotionPaused(!paused)}>
      <Icon name={paused ? "play" : "pause"} className="text-xs" />
      {paused ? "Play motion" : "Pause motion"}
    </button>
  );
}
